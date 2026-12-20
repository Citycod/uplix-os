# Milestone index and merge policy

| # | File | Gate (from PRD section 9) |
| --- | --- | --- |
| M0 | [M0-foundation.md](M0-foundation.md) | Deploys with a styled shell |
| M1 | [M1-identity-tenancy.md](M1-identity-tenancy.md) | Two users cannot see each other's data |
| M2 | [M2-goals-tasks.md](M2-goals-tasks.md) | Year goal rolls down to tasks |
| M3 | [M3-today-planner.md](M3-today-planner.md) + [M3-closeout.md](M3-closeout.md) | Plan a real day in under 60 seconds |
| M4 | [M4-habits-reflection.md](M4-habits-reflection.md) | A week of real habit logging works |
| M5 | [M5-review-dashboard.md](M5-review-dashboard.md) | First real Sunday review completed |
| M6 | [M6-people.md](M6-people.md) | 5 real contacts logged |
| M7 | [M7-personal-finance.md](M7-personal-finance.md) | Monthly summary matches your records |
| M8 | [M8-books-manual.md](M8-books-manual.md) | One real book fully logged |
| M9 | [M9-harden-v1.md](M9-harden-v1.md) | v1 acceptance checklist fully ticked |

## Merge policy (learned from M0 to M3)
1. **One milestone, one PR, merged to `main` before the next milestone starts.** Do not stack branches on unmerged branches.
2. Branch every milestone from the latest `main`: `git switch main && git pull && git switch -c m<N>-<name>`.
3. A milestone is done only when its acceptance list is ticked, CI is green, and a different agent has reviewed the diff.
4. Migrations are append-only and timestamped after the latest one on `main`. Apply to production only after the PR is merged.
5. Never build the next milestone's feature early. Leave marked slots instead.

## Conventions every milestone inherits
- Package manager is **pnpm**: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm db:test`, `pnpm build`, `pnpm test:e2e`.
- Workspace and user come from `getCurrentWorkspace()` in `src/features/identity/queries.ts`. Never trust a client-sent workspace id.
- Day logic uses `dateInTimezone`, `weekStart` (Monday), `addCalendarDays` from `src/features/planning/date-logic.ts`. Put new pure date helpers there, with unit tests using fixed dates.
- Sections and nav live in `src/lib/navigation.ts`. Flip the `milestone` label there when a placeholder page becomes real.
- Each feature gets its own folder under `src/features/<module>/` (actions, queries, schemas, components, tests).
- Every new table: `workspace_id`, timestamps, RLS (select/insert/update/delete), composite FKs `(workspace_id, id)`, and pgTAP tests proving cross-workspace reads and writes fail.
- Supabase config file is `supabase/config.jsonc` (new CLI), not `config.toml`.
