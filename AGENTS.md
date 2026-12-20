# AGENTS.md: rules for every coding agent (Claude, Codex, Gemini)

This is the single source of truth. `CLAUDE.md` and `GEMINI.md` only point here.

## Project
UPLIX OS is a private personal-growth operating system for one user first (career, spiritual, finance, social life), SaaS-ready later. Full spec: `docs/PRD.md`. Current work: the milestone file named in your task, under `docs/milestones/`.

## Read before you code
1. `docs/PRD.md` (sections 3, 7, 8 matter most)
2. The milestone file you were given
3. Existing code in the feature folder you will touch

## Stack
Next.js (App Router) + TypeScript (strict), Tailwind CSS, shadcn/ui, React Hook Form + Zod, Supabase (Postgres, Auth, Storage, RLS), Recharts, Vitest, Playwright, Vercel.

Package manager: pnpm 12.23.0. Use the committed `pnpm-lock.yaml`.

## Layout
```
src/app/                 routes only; thin
src/features/<module>/   components/, actions.ts, queries.ts, schemas.ts, types.ts
src/lib/                 shared helpers (supabase clients, dates, money, utils)
supabase/migrations/     all schema changes, timestamped SQL
supabase/tests/          pgTAP tests (RLS tests are release blockers)
docs/                    PRD and milestone specs
```

## Hard rules
1. **Scope.** Build only the current milestone. If something is missing from the milestone, stop and say so. Do not add features, tables or screens from later milestones.
2. **Schema** changes only through new migration files in `supabase/migrations/`. Never edit an applied migration. Never change the schema from the dashboard.
3. **Every table** has `workspace_id`, `created_at`, `updated_at`, and RLS enabled with select/insert/update/delete policies using `public.is_workspace_member(workspace_id)`.
4. **Child tables** must not allow cross-workspace links: use composite foreign keys `(workspace_id, id)`.
5. **Money** is integer minor units (`bigint`, kobo). No floats. Format only at the UI edge.
6. **Dates:** `date` for calendar days, `timestamptz` for moments. Day logic uses the workspace timezone (default `Africa/Lagos`).
7. **Validation:** a Zod schema for every mutation, shared by the form and the server action. Server actions re-check the user session and workspace membership.
8. **Secrets:** the service-role key and AI keys stay on the server. Never prefix them with `NEXT_PUBLIC_`. Never commit `.env*` (only `.env.example`).
9. **Privacy:** records on private life areas or private habits, journal text, people notes and finance data are never cached offline (service worker caches the app shell only) and never sent to an AI by default.
10. **TypeScript:** no `any`, no `@ts-ignore`. Prefer server components; use client components only for interaction.
11. **UI:** every list has loading, empty and error states. Mobile first. Touch targets at least 44px. Visible labels on all inputs. Verb-first button text.
12. **Tests:** each milestone ships with tests for its logic and RLS. Run `pnpm lint`, `pnpm typecheck`, `pnpm test` before saying you are done.

## Workflow for a milestone
1. Branch: `m<N>-<short-name>` from `main`.
2. Migrations and RLS first, then pgTAP tests, then server code, then UI.
3. Commit in small steps with clear messages.
4. Finish with a summary: what was built, what is not done, how to run it, any decision you made that the milestone did not cover.
5. A different agent reviews the diff against the milestone's acceptance criteria before merge.

## Reviewer checklist
- Anything outside milestone scope?
- Any table missing RLS or workspace_id?
- Any query that trusts a client-sent `workspace_id` without membership check?
- Any float used for money?
- Any secret exposed to the client?
- Are empty, loading and error states present?
- Do tests actually fail when the behaviour is broken?

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
