# UPLIX OS

A private personal-growth operating system: goals, daily planning, habits, weekly reviews, people, personal finance and reading, across four life areas (career, spiritual, finance, social). Built mobile first as an installable PWA. SaaS-ready architecture, personal-first scope.

- Spec: [`docs/PRD.md`](docs/PRD.md)
- Agent rules: [`AGENTS.md`](AGENTS.md)
- Build plan: [`docs/milestones/`](docs/milestones/)

## Status
| Milestone | Scope | State |
| --- | --- | --- |
| M0 | Foundation | local shell complete; Vercel preview pending |
| M1 | Identity and tenancy | migration drafted |
| M2 | Goals and tasks | not started |
| M3 | Today and planner | not started |

## Local setup
```bash
npm install
npm run dev
```

Open `http://localhost:3000/app/today`. M0's placeholder shell does not require Supabase or an AI API key. For M1, copy `.env.example` to `.env.local` and fill in the Supabase values.

The installed Supabase CLI generates `supabase/config.jsonc` rather than the `config.toml` named in the M0 spec. To work with the drafted M1 migration locally, start Docker, then run `npx supabase start` and `npm run db:reset`.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Install the Playwright browser once with `npx playwright install chromium` before running the end-to-end check. On Windows PowerShell with script execution disabled, use `npm.cmd` and `npx.cmd` in place of `npm` and `npx`.
