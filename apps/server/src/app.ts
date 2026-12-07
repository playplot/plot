// The HTTP API: one POST route per Claude feature, each checked against the shared contract in @alter/core.
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { requests, type Route, type Status } from '@alter/core';
import { createAI, type Ask } from './ai';

export function createApp({ ask, ready, model }: { ask: Ask; ready: () => boolean; model: string }) {
  const ai = createAI(ask);
  const app = new Hono();
  app.use('/api/*', async (c, next) => {
    c.header('Cache-Control', 'no-store');
    await next();
  });
  app.get('/api/status', (c) => c.json({ ai: ready(), model } satisfies Status));
  for (const route of Object.keys(requests) as Route[]) {
    app.post('/api/' + route, bodyLimit({ maxSize: 100_000, onError: (c) => c.json({ error: 'too large' }, 413) }), async (c) => {
      const body = requests[route].safeParse(await c.req.json().catch(() => null));
      if (!body.success) return c.json({ error: 'bad request' }, 400);
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the route name picks the matching handler and schema
        return c.json(await (ai[route] as (b: any) => Promise<unknown>)(body.data));
      } catch (e) {
        console.error('AI request failed:', (e as Error).message);
        return c.json({ error: 'ai unavailable' }, 502);
      }
    });
  }
  return app;
}
