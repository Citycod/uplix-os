# M3: Today and planner

**Goal:** a screen you can open each morning and know what to do in under 60 seconds.
**Read first:** `AGENTS.md`, PRD sections 4 and 5 (flow C).

## Build
- `/app/today`: greeting and date, **Top 3** priorities (pin up to 3 tasks for today), other tasks with the goal each feeds, quick-add
- Carry-over: unfinished tasks roll to the next day once; after 3 rolls ask: do it, reschedule or drop. Never duplicate the task
- Planner: week view and month view, drag or tap to reschedule
- Quick-add (+) from anywhere: task now, other types stubbed behind a feature list for later milestones
- Swipe or tap to complete on mobile

## Do not build
Habits, people follow-ups, evening reflection, finance, dashboard (later milestones). Leave clearly marked empty slots on Today for habits and follow-ups.

## Acceptance
- [ ] Pin 3 tasks; a 4th is refused with a clear message
- [ ] A task rolled 3 times triggers the decision prompt
- [ ] Day boundaries follow the workspace timezone (test across midnight in Africa/Lagos)
- [ ] Today loads in under 1 second on a throttled mobile profile
- [ ] Start using it for real goals after this milestone

## Paste-ready prompt
> Read AGENTS.md and docs/milestones/M3-today-planner.md. Implement M3 only, on branch `m3-today-planner`. Roll-over and Top 3 logic must be unit tested with fixed clock inputs.
