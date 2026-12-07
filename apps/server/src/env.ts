// Loads .env (repo root first, then this app's folder) before anything reads process.env.
// Imported first by index.ts; a plain import, because top-level await hangs under `tsx watch`.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

for (const file of ['../../../.env', '../.env']) {
  const path = fileURLToPath(new URL(file, import.meta.url));
  if (existsSync(path)) process.loadEnvFile(path);
}
