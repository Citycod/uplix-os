# M0: Foundation

**Goal:** an empty but production-shaped app that deploys.
**Read first:** `AGENTS.md`, PRD sections 8 and 9.

## Build
- Next.js (App Router, TypeScript strict), Tailwind, shadcn/ui initialised
- Folder layout from `AGENTS.md` (empty feature folders are fine)
- Supabase client helpers in `src/lib/supabase/` (browser, server, middleware) using `@supabase/ssr`
- Supabase local configuration via `pnpm exec supabase init` (the installed CLI generates `supabase/config.jsonc`)
- Design tokens: dark-first with light mode, one accent colour, four fixed life-area colours (career blue, spiritual purple, finance green, social amber), Geist or Inter, 4/8px spacing
- App shell: desktop sidebar, mobile bottom bar (Today, Goals, Add, Review, More). Routes exist as placeholder pages under `/app/*`
- Scripts: `lint`, `typecheck`, `test` (Vitest), `test:e2e` (Playwright), `db:reset`, `db:test`
- CI (GitHub Actions): install, lint, typecheck, unit tests on every PR
- Vercel project linked; preview deploys on PRs

## Do not build
Auth, database tables, any feature screen, PWA manifest (M1).

## Acceptance
- [ ] `pnpm lint && pnpm typecheck && pnpm test` pass
- [ ] App deploys to Vercel and shows the styled shell on phone and desktop
- [ ] `.env.example` lists every variable; no secrets committed
- [ ] CI is green on a test PR

## Paste-ready prompt
> Read AGENTS.md and docs/milestones/M0-foundation.md. Implement M0 only, on branch `m0-foundation`. Ask before adding any dependency not named in AGENTS.md. When done, give me the summary described in AGENTS.md.
