import { Queue, Worker } from 'bullmq';
import env from '../config/env.js';
import { createBullmqConnection } from './bullmqConnection.js';
import { runDailyReminderScan } from './reminderProcessor.js';

const QUEUE_NAME = 'reminders';
const REPEATABLE_JOB_ID = 'daily-reminder-scan';

export function jobsAreEnabled() {
  return Boolean(env.enableJobs && env.redisUrl);
}

export async function startReminderJobs() {
  if (!jobsAreEnabled()) {
    if (env.enableJobs && !env.redisUrl) {
      console.log(
        '[jobs] ENABLE_JOBS is true but REDIS_URL is missing; reminder worker not started.',
      );
    } else {
      console.log('[jobs] Reminder jobs disabled (set ENABLE_JOBS=true and REDIS_URL to enable).');
    }
    return async () => {};
  }

  const queueConnection = createBullmqConnection(env.redisUrl);
  const workerConnection = createBullmqConnection(env.redisUrl);

  const queue = new Queue(QUEUE_NAME, { connection: queueConnection });

  await queue.add(
    'scan',
    {},
    {
      repeat: {
        pattern: env.reminderCron,
        tz: env.appTimezone,
      },
      jobId: REPEATABLE_JOB_ID,
    },
  );

  const worker = new Worker(
    QUEUE_NAME,
    async () => {
      const count = await runDailyReminderScan();
      console.log(`[jobs] Reminder scan complete for ${env.appTimezone}: ${count} user(s) logged.`);
    },
    {
      connection: workerConnection,
      concurrency: 1,
      drainDelay: 60,
      stalledInterval: 300_000,
    },
  );

  worker.on('error', (err) => {
    console.warn('[jobs] Worker error:', err.message);
  });

  console.log(
    `[jobs] Reminder worker started (cron="${env.reminderCron}", tz="${env.appTimezone}").`,
  );

  return async function stopReminderJobs() {
    await worker.close();
    await queue.close();
    queueConnection.disconnect();
    workerConnection.disconnect();
  };
}
