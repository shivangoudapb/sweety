import './config/loadEnv.js';
import env from './config/env.js';
import app from './app.js';
import { startReminderJobs } from './jobs/reminderJobs.js';
import { closePool, getPool } from './db/pool.js';

let stopReminderJobs = async () => {};

const server = app.listen(env.port, () => {
  getPool();
  console.log(`Sweety API listening on http://localhost:${env.port}`);
  startReminderJobs()
    .then((stop) => {
      stopReminderJobs = stop;
    })
    .catch((err) => {
      console.error('[jobs] Failed to start reminder worker:', err.message);
    });
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down…`);
  server.close(async () => {
    await stopReminderJobs();
    await closePool();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
