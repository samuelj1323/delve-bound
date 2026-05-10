# Delve Bound

Terminal-styled scaffold for Delve Bound: React + TanStack Router + Tailwind CSS 4 front end, deployed behind a Cloudflare Worker with SQLite on **D1**.

## Prerequisites

- [Node.js](https://nodejs.org/) 22+ (recommended)
- [pnpm](https://pnpm.io/) **or** npm (npm is validated in CI-style checks here if pnpm hits local filesystem EPERM quirks)

## Install

```bash
pnpm install

# alternatively
npm install
```

## Local UI (Vite)

```bash
pnpm dev

# npm alternative
npm run dev
```

Open the printed localhost URL.

The client proxies `/api/*` requests to **http://127.0.0.1:8787** once Wrangler dev is running (see below).

## Worker + assets + D1 (Wrangler)

Build the SPA first:

```bash
pnpm build # or npm run build
```

Apply migrations to the **local** D1 database:

```bash
pnpm migrate:local # or npm run migrate:local
```

Then start the Worker (serves `./dist` and `/api/*` routes):

```bash
pnpm cf:dev # or npm run cf:dev
```

Workflow for full-stack tweaks during UI work:

1. `pnpm build`
2. `pnpm cf:dev` (keep running)
3. In another terminal, `pnpm preview` — or iterate with `pnpm dev` proxied against `cf:dev`.

When you rotate API contracts, rerun `pnpm build` before reloading `cf:dev` so refreshed assets mirror the SPA.

Create a Cloudflare-hosted D1 instance when you deploy:

```bash
wrangler d1 create delve-bound-db
```

Replace the stub `database_id` in [`wrangler.toml`](./wrangler.toml) with that UUID **before deploying to prod**, then run `wrangler d1 migrations apply delve-bound-db --remote`.

## Scripts

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Vite dev server with `/api` proxy |
| `pnpm build` | Production SPA bundle (`dist`) |
| `pnpm check` | TypeScript project references (`tsc -b`) |
| `pnpm preview` | Local static preview of `dist/` |
| `pnpm cf:dev` | Cloudflare Workers dev with assets binding |
| `pnpm migrate:local` | Apply `migrations/*` locally |
| `pnpm deploy` | Publish Worker + configured assets |

## Project map

```
src/routes           TanStack file routes (`__root`, `/`, `/game/$gameId`)
src/components/ui    Panels, pseudo-terminal primitives, CreatureSprite stub
worker/src           Hono-lite router for `/api/*` + SPA asset fallback
migrations           D1 SQL migrations (currently metadata stub table)
docs                 Roadmap (page-by-page planning)
```

## Notes

Auth, multiplayer realtime, LLM ingestion, and real creature generation intentionally stay out of the scaffold—they are spelled out inside `docs/DELVE_BOUND_ROADMAP.md` for phased delivery.
