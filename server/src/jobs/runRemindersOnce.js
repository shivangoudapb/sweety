import '../config/loadEnv.js';
import { closePool } from '../db/pool.js';
import { runDailyReminderScan } from './reminderProcessor.js';

async function main() {
  const count = await runDailyReminderScan();
  console.log(`Reminder scan logged ${count} user(s).`);
  await closePool();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
