# M3 closeout (do before starting M4)

M3 code is built and passes lint, typecheck, 17 unit tests, 42 pgTAP assertions and build. Three acceptance items were never verified. Do them on the M3 branch, then merge PR #4.

- [ ] **Run Playwright** for M3 (`pnpm test:e2e`): pin 3 tasks, 4th refused; complete a task; reschedule in planner; mobile and desktop
- [ ] **Measure Today load** on a throttled mobile profile (Chrome DevTools: Fast 4G, 4x CPU slowdown) against the production build. Target: under 1 second to usable content. Record the number in the PR description. If it fails, fix the slow query before merging
- [ ] **Midnight test in Africa/Lagos**: a pgTAP or unit test showing a task rolled at 23:59 and 00:01 Lagos time lands on the right day
- [ ] Merge PR #4 into `main`; confirm production Supabase already has `20261221000100`
- [ ] Update the README status table: M0 to M3 done

## Paste-ready prompt
> Read AGENTS.md and docs/milestones/M3-closeout.md. On branch `m3-today-planner` do only the unchecked items. Report the measured Today load time and any failure. Do not start M4.
