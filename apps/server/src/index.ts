// Starts the server. Development: the API on 4318 behind Vite (npm run dev). Production (npm start): the API plus the built web app on PORT or 4317.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './app';

for (const file of ['../../../.env', '../.env']) {
  const path = fileURLToPath(new URL(file, import.meta.url));
  if (existsSync(path)) process.loadEnvFile(path);
}
const { ask, ready, model } = await import('./claude');

const production = process.argv.includes('--production');
const port = Number(process.env.PORT || (production ? 4317 : 4318));
const app = createApp({ ask, ready, model });
if (production) {
  const root = fileURLToPath(new URL('../../web/dist', import.meta.url));
  app.use('/*', serveStatic({ root }));
  app.get('*', serveStatic({ root, path: 'index.html' }));
}
serve({ fetch: app.fetch, hostname: process.env.HOST || '127.0.0.1', port }, () =>
  console.log(
    'ALTER ' + (production ? 'app' : 'API') + '  http://127.0.0.1:' + port + '  -  ' + (ready() ? 'Claude replies on (' + model + ')' : 'no ANTHROPIC_API_KEY in .env, scripted replies'),
  ),
);
