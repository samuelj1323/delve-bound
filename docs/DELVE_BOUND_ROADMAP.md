# Delve Bound roadmap

Incremental delivery plan aligned with multiplayer D&D vibes, realtime quest streaming, Claude Code-ish UI, D1 persistence, and 8-bit avatars generated in-browser.

Legend: **Done** ✓ means satisfied in scaffold. **Next** is the actionable slice immediately after scaffold.

---

## M0 · Scaffold (**Done ✓**)

Done:

- TanStack Router + React + Vite SPA with lobby + `/game/$gameId`.
- Tailwind v4 Ink/terminal primitives (`Panel`, `Kbd`, `StatusLine`, `LogStream`).
- Creature canvas placeholder + branding constants.
- Worker + Hono-style `/api` stub + `wrangler` assets pipeline + D1 binding + first migration.

Next:

- Replace placeholder `database_id` in `wrangler.toml` with a real D1 ID from `wrangler d1 create`.
- Automate `build → cf:dev` loop (optional script) if day-to-day iteration feels slow.

---

## M1 · Lobby + session lifecycle

Goal: turn the lobby into a flow that creates/joins sessions with stable IDs (still no auth).

Next:

- Wire create/join actions to D1 tables (`sessions`, `session_members` stub).
- Surface session list + copyable invite links.
- Basic optimistic UI + error toasts (terminal-styled).

Depends on: M0.

---

## M2 · Realtime transport + quest fan-out

Goal: everyone sees the same quest updates in real time.

Next:

- Choose WebSocket host (Durable Object room vs PartyKit-style service).
- Define event schema (`quest.chunk`, `party.state`, `dice.roll`, etc.).
- Backpressure / reconnect story for flaky clients.

Depends on: M1 (session IDs), M3 (events carrying LLM output).

---

## M3 · LLM orchestration

Goal: centralized quest narration with guardrails.

Next:

- Prompt templates + moderation pass.
- Decide provider (`Workers AI`, external HTTP, or both behind feature flag).
- Queue + idempotency when persisting streamed tokens to D1.

Depends on: M2 for broadcast, M5 for durable transcript.

---

## M4 · Creatures + pixel pipeline

Goal: generated 8-bit avatars that feel like Claude Code’s retro mascots.

Next:

- Replace canvas stub with composable layers (poses, accessories, palette swaps).
- Optional sprite sheet export + caching (KV/R2) if assets get heavy.
- Tie creature seed to player/session for reproducibility.

Depends on: M1 (player identity placeholder even without auth).

---

## M5 · Persistence + ops

Goal: durable history (quests, rolls, DM overrides).

Next:

- Expand D1 schema (normalized events + materialized views if needed).
- Backup/restore story for local dev.
- Observability (structured logs, tail filters) for Worker + DO.

Depends on: M1–M3 foundations.

---

## Page-by-page checklist template

Use this table when you drive follow-up work:

| Page / surface | Done | Next | Depends on |
|----------------|------|------|------------|
| Lobby | ✓ shell | session create/join | M1 |
| Session | ✓ shell | encounter layout + feed | M2 |
| Settings | – | display name + theme | M1 |

Update this file as scope shifts (Delve Bound is a working title—rename everywhere under `src/config/branding.ts` when you lock branding).
