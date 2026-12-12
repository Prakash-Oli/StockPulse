import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { createApp } from '../server/app.js';

async function createIsolatedServer() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'stockpulse-test-'));
  const dataFile = path.join(tmpDir, 'workspace.json');
  const { app } = createApp({ apiKey: 'demo-key-here', dataFile });
  const server = app.listen(0);
  await once(server, 'listening');
  const { port } = server.address();

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    dataFile,
    async cleanup() {
      await new Promise((resolve) => server.close(resolve));
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  };
}

test('Portfolio API adds, updates, computes P&L/allocation, and removes holdings', async () => {
  const srv = await createIsolatedServer();
  try {
    const emptyRes = await fetch(`${srv.baseUrl}/api/portfolio`);
    assert.equal(emptyRes.status, 200);
    const emptyBody = await emptyRes.json();
    assert.equal(emptyBody.summary.positionsCount, 0);
    assert.equal(emptyBody.summary.totalValue, 0);

    // Add AAPL (demo price 228.45) at avgCost 200
    const addRes1 = await fetch(`${srv.baseUrl}/api/portfolio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticker: 'aapl', shares: 10, avgCost: 200 })
    });
    assert.equal(addRes1.status, 201);
    const body1 = await addRes1.json();
    assert.equal(body1.positions.length, 1);
    assert.equal(body1.positions[0].ticker, 'AAPL');
    assert.equal(body1.summary.totalCost, 2000);
    assert.equal(body1.summary.totalValue, 2284.5);
    assert.equal(body1.summary.totalPnL, 284.5);
    assert.equal(body1.positions[0].allocationPercent, 100);

    // Add NVDA (demo price 138.60)
    const addRes2 = await fetch(`${srv.baseUrl}/api/portfolio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticker: 'NVDA', shares: 10, avgCost: 120 })
    });
    assert.equal(addRes2.status, 201);
    const body2 = await addRes2.json();
    assert.equal(body2.positions.length, 2);
    const totalAlloc = body2.positions.reduce((s, p) => s + p.allocationPercent, 0);
    assert.ok(Math.abs(totalAlloc - 100) < 0.2);

    // Reject invalid holding input
    const badRes = await fetch(`${srv.baseUrl}/api/portfolio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticker: 'AAPL', shares: -5, avgCost: 100 })
    });
    assert.equal(badRes.status, 400);

    // Delete AAPL
    const delRes = await fetch(`${srv.baseUrl}/api/portfolio/AAPL`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
    const delBody = await delRes.json();
    assert.equal(delBody.positions.length, 1);
    assert.equal(delBody.positions[0].ticker, 'NVDA');
  } finally {
    await srv.cleanup();
  }
});

test('Price Alerts API creates, evaluates triggers, and deletes alerts', async () => {
  const srv = await createIsolatedServer();
  try {
    // AAPL demo price is 228.45: target above 220 should trigger immediately
    const createTriggered = await fetch(`${srv.baseUrl}/api/alerts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticker: 'AAPL', condition: 'above', targetPrice: 220 })
    });
    assert.equal(createTriggered.status, 201);
    const triggeredBody = await createTriggered.json();
    assert.equal(triggeredBody.newlyTriggered.length, 1);
    assert.equal(triggeredBody.alerts[0].triggered, true);

    // NVDA demo price is 138.60: target above 200 should stay watching
    const createWatching = await fetch(`${srv.baseUrl}/api/alerts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticker: 'NVDA', condition: 'above', targetPrice: 200 })
    });
    assert.equal(createWatching.status, 201);
    const watchingBody = await createWatching.json();
    const nvdaAlert = watchingBody.alerts.find((a) => a.ticker === 'NVDA');
    assert.equal(nvdaAlert.triggered, false);

    // Delete alert
    const delRes = await fetch(`${srv.baseUrl}/api/alerts/${nvdaAlert.id}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
    const delBody = await delRes.json();
    assert.equal(delBody.alerts.length, 1);
  } finally {
    await srv.cleanup();
  }
});
