import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { createApp } from '../server/app.js';

async function startTestServer() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'stockpulse-api-'));
  const { app } = createApp({
    apiKey: 'demo-key-here',
    dataFile: path.join(tmpDir, 'workspace.json')
  });
  const server = app.listen(0);
  await once(server, 'listening');
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  };
}

test('GET /api/health returns service status and cache stats', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.mode, 'demo');
    assert.ok(body.cache);
  } finally {
    await srv.close();
  }
});

test('GET /api/sectors and /api/stocks return valid sector quotes and support cache clearing', async () => {
  const srv = await startTestServer();
  try {
    const sectorsRes = await fetch(`${srv.baseUrl}/api/sectors`);
    assert.equal(sectorsRes.status, 200);
    const sectorsBody = await sectorsRes.json();
    assert.ok(sectorsBody.sectors.length >= 6);

    const stocksRes1 = await fetch(`${srv.baseUrl}/api/stocks?category=Space`);
    assert.equal(stocksRes1.status, 200);
    const stocksBody1 = await stocksRes1.json();
    assert.equal(stocksBody1.meta.cached, false);
    assert.equal(stocksBody1.stocks.length, 5);

    const stocksRes2 = await fetch(`${srv.baseUrl}/api/stocks?category=Space`);
    const stocksBody2 = await stocksRes2.json();
    assert.equal(stocksBody2.meta.cached, true);

    const clearRes = await fetch(`${srv.baseUrl}/api/cache/clear`, { method: 'POST' });
    assert.equal(clearRes.status, 200);
    const clearBody = await clearRes.json();
    assert.equal(clearBody.cleared, true);
    assert.ok(clearBody.clearedEntries >= 1);
  } finally {
    await srv.close();
  }
});

test('GET /api/stocks/:ticker/intraday and error routes return expected HTTP codes', async () => {
  const srv = await startTestServer();
  try {
    const intradayRes = await fetch(`${srv.baseUrl}/api/stocks/NVDA/intraday?range=1M`);
    assert.equal(intradayRes.status, 200);
    const intradayBody = await intradayRes.json();
    assert.equal(intradayBody.ticker, 'NVDA');
    assert.equal(intradayBody.series.length, 30);

    const missingStockRes = await fetch(`${srv.baseUrl}/api/stocks/UNKNOWNXYZ/intraday`);
    assert.equal(missingStockRes.status, 404);
    const missingBody = await missingStockRes.json();
    assert.equal(missingBody.error.code, 'TICKER_NOT_FOUND');

    const unknownApiRes = await fetch(`${srv.baseUrl}/api/does-not-exist`);
    assert.equal(unknownApiRes.status, 404);
    const unknownApiBody = await unknownApiRes.json();
    assert.equal(unknownApiBody.error.code, 'NOT_FOUND');

    const htmlRes = await fetch(`${srv.baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const htmlText = await htmlRes.text();
    assert.ok(htmlText.includes('StockPulse'));
  } finally {
    await srv.close();
  }
});
