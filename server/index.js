import { createApp } from './app.js';

const { app, config } = createApp();

const server = app.listen(config.port, () => {
  const modeLabel = config.isDemoMode ? 'DEMO MODE (built-in market dataset)' : 'LIVE MODE (StockData.org API)';
  console.log(`\n  StockPulse Node.js server running`);
  console.log(`  Local:   http://localhost:${config.port}`);
  console.log(`  Mode:    ${modeLabel}\n`);
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}. Closing StockPulse server gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
