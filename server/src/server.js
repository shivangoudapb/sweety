import 'dotenv/config';
import env from './config/env.js';
import app from './app.js';
import { closePool, getPool } from './db/pool.js';

const server = app.listen(env.port, () => {
  getPool();
  console.log(`Sweety API listening on http://localhost:${env.port}`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down…`);
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
