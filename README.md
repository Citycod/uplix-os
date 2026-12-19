# UPLIX OS

A private personal-growth operating system: goals, daily planning, habits, weekly reviews, people, personal finance and reading, across four life areas (career, spiritual, finance, social). Built mobile first as an installable PWA. SaaS-ready architecture, personal-first scope.

- Spec: [`docs/PRD.md`](docs/PRD.md)
- Agent rules: [`AGENTS.md`](AGENTS.md)
- Build plan: [`docs/milestones/`](docs/milestones/)

## Status
| Milestone | Scope | State |
| --- | --- | --- |
| M0 | Foundation | not started |
| M1 | Identity and tenancy | migration drafted |
| M2 | Goals and tasks | not started |
| M3 | Today and planner | not started |

## Local setup (after M0)
```bash
cp .env.example .env.local   # fill in Supabase values
npm install
npx supabase start           # local Postgres + Auth
npx supabase db reset        # apply migrations
npm run dev
```
