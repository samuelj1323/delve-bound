/// <reference types="@cloudflare/workers-types" />

import { Hono } from 'hono';

const APP_VERSION = '0.0.1';

type DelveBoundBindings = {
  ASSETS: Fetcher;
  DB: D1Database;
  APP_VERSION: string;
};

export const app = new Hono<{ Bindings: DelveBoundBindings }>();

app.get('/api/health', (c) => c.json({ ok: true }));

app.get('/api/version', (c) =>
  c.json({
    worker: APP_VERSION,
    env: c.env.APP_VERSION ?? 'unset',
    runtime: 'cloudflare-workers',
  }),
);

app.get('/api/db/ping', async (c) => {
  const statement = c.env.DB.prepare('SELECT sqlite_version() AS version');

  try {
    const row = await statement.first<{ version: string }>();

    return c.json({ ok: Boolean(row?.version), sqlite: row?.version ?? null });
  } catch {
    return c.json({ ok: false, sqlite: null, error: 'd1_unreachable' }, 503);
  }
});

const handler: ExportedHandler<DelveBoundBindings> = {
  async fetch(request, env, ctx) {
    const pathname = new URL(request.url).pathname;

    if (pathname.startsWith('/api/')) {
      return app.fetch(request, env, ctx);
    }

    const candidate = await env.ASSETS.fetch(request);
    if (candidate.status !== 404) {
      return candidate;
    }

    const fallbackUrl = new URL('/index.html', request.url);
    return env.ASSETS.fetch(new Request(fallbackUrl.toString(), request));
  },
};

export default handler;
