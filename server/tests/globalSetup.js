import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.join(__dirname, '..');

export default function globalSetup() {
  process.env.NODE_ENV = 'test';
  dotenv.config({ path: path.join(serverRoot, '.env') });

  const testUrl = process.env.TEST_DATABASE_URL;
  if (!testUrl || !testUrl.includes('test')) {
    throw new Error('TEST_DATABASE_URL must be set and contain "test"');
  }

  const result = spawnSync(
    'npx',
    ['node-pg-migrate', 'up', '--database-url-var', 'TEST_DATABASE_URL'],
    {
      cwd: serverRoot,
      env: { ...process.env, NODE_ENV: 'test' },
      shell: true,
      stdio: 'inherit',
    },
  );

  if (result.status !== 0) {
    throw new Error('Failed to run test database migrations');
  }
}
