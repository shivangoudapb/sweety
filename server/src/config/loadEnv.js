import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const serverRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envPath = path.join(serverRoot, '.env');

// Local dev: server/.env must win over a stray DATABASE_URL in the shell (dotenv default does not override).
const override = process.env.NODE_ENV !== 'production';
dotenv.config({ path: envPath, override });