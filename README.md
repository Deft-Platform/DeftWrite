# DeftWrite

A focused producer's cockpit for one creator: capture ideas, work **one thing at
a time**, draft it (Tiptap editor, AI, outline, focus mode, Pomodoro), then
export/publish it. The queue has three tiers — a single **Now** slot for what
you're working on, with **Drafts** and **Ideas** tucked into collapsed sections
below — so half-finished work doesn't pile up or invite constant context-switching.
Capturing a new idea stays one line; pick a content type (Post, Email, Article,
Whitepaper, Course, Book) right there.

Tier 2 (staff-only). Prototype stage: draft state is client-only (localStorage);
the tRPC server and Drizzle schema under `server/` and `packages/db/` are
scaffolded for the future storage/auth layer but not yet wired into the app.

### Scope (decided)

DeftWrite is the authoring surface and the system of record for Ethan's own
production. **Out of scope:** external task tracking (Jira) and any Confluence
sync — priority and status live natively on the draft, not mirrored elsewhere.
**Feedback** is handled in-app via shareable reviewer links (needs the server +
auth; not built yet). **Publishing** has a single target: DeftWrite hands a
finished draft to **DeftMarketing**, which is the distribution hub that owns the
idea → publication pipeline across channels (website via DeftWeb, email lists,
social). No per-channel adapters in DeftWrite, no Confluence. See issue #31;
gated on DeftWrite's server (#21) and a DeftMarketing API.

## AI (halo / Gemma)

The chat sidebar talks to the self-hosted **halo** gateway (OpenAI-compatible,
Tailscale-only), defaulting to `gemma-4-26b`. The Vite dev server proxies browser
calls at `/halo/*` to the gateway and injects the API key server-side, so the key
never reaches the browser or the repo. Config is read from `HALO_BASE_URL` /
`HALO_API_KEY` env vars, else from the shared halo-inference env file
(override with `HALO_ENV_FILE`). This is a **dev-server feature** — the built
static app has no proxy, so production AI will move to the tRPC server later.

## Stack

React · TypeScript · Vite · Tailwind CSS v4 · Tiptap · shadcn/ui · lucide-react.
Monorepo via Bun workspaces (`web`, `server`, `packages/*`).

## Develop

100% web — no install step beyond deps. One command opens it:

```bash
bun install
bun run dev          # starts the app AND auto-opens http://localhost:5173
bun run dev:all      # web + tRPC server together
```

`bun run dev` works from the repo root or from `web/`. It auto-opens a browser
tab; AI only works under `bun run dev` (that's what runs the `/halo` proxy).

## Quality gates / browser QA routine

```bash
cd web
bun run typecheck   # tsc --noEmit
bun run build       # tsc -b && vite build
bun run qa          # typecheck + full browser E2E (one command)
bun run e2e         # just the E2E suite
bun run e2e:headed  # watch it run in a real browser
bun run e2e:ui      # Playwright's interactive UI mode
bun run e2e:report  # open the last HTML report
```

`bun run e2e` is **self-contained**: Playwright boots its own dev server on port
`5199` (with the `/halo` AI proxy) for the run and shuts it down after, so you
don't need a server running. It won't touch a dev server you have open on
5173/5174. Point it at an already-running instance with `QA_BASE_URL=...`.
Failures capture a screenshot + video + trace under `web/test-results/`.

The suite (20 checks, real assertions) covers every main feature:
- `mup-qa` — icons render, reload-safe draft persistence, draft-list navigation,
  queue highlight, Markdown + DOCX export, no console errors.
- `features-qa` — pomodoro countdown, focus mode, content-type switching +
  persistence, outline auto-generation + scroll (ECD-4), toolbar formatting.
- `ai-qa` — a live halo/Gemma chat reply (ECD-7).
- `core-flows` — draft create/delete, persona switch, font cycle, Save/File-It
  status advance, inbox capture → promote, priority sorting.

## Status

Working: a focus Queue — a single **Now** slot plus collapsed **Drafts (N)** and
**Ideas (N)** sections; capture a line (choose its content type) and it becomes
Now; writing into an idea promotes it to a draft; deleting asks to confirm first.
Open/switch items,
write rich text, autosave + reload-safe persistence, switch content types, focus
mode, Pomodoro, a live outline/TOC from headings (ECD-4), AI chat on the halo
gateway (ECD-7), a **scoped co-pilot** with Accept/Reject/Iterate suggestions
(ECD-9, see below), **Visual boxes** (see below), and export to Markdown, DOCX, and
PDF/print (ECD-11).

### Co-pilot (scoped chat + suggestions)

Select a block or section in the editor and the right sidebar scopes to it — a
"Focused" chip shows the passage (clear it to go back to the whole document). For
general chat the model gets both the selection and the full draft and decides
which to act on. Rewrite actions (Rewrite / Shorten / Lengthen / Fix grammar, or
"Rewrite selection") return a **suggestion card** you can **Accept** (applies the
change to the doc), **Reject**, or **Iterate** (refine with another instruction).

### Visuals

Insert a **Visual** box in the editor ("Visual" in the toolbar). Click it to select
it; the right sidebar becomes an iteration panel where you prompt and
Generate/Regenerate — the model writes a self-contained SVG figure in your house
style. Generation is async, so you keep writing while it builds. The co-pilot can
also propose a visual ("Suggest Visual"): it drops a *Suggested* box with a prompt
for you to approve and generate. The house style is configured in Settings →
Visuals. Today the engine produces SVG via halo; raster image-gen / gif-sourcing
can slot behind the same box later.

Deferred (see GitHub issues): inline comments (ECD-8), AI suggestions that edit
the draft (ECD-9), persona prompt management UI (ECD-10), version history
(ECD-12), productivity dashboard (ECD-13), inbox drag-and-drop (ECD-14),
custom keyboard shortcuts (ECD-15).
