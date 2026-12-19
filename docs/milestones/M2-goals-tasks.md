# M2: Goals and tasks

**Goal:** turn a year goal into tasks, and see real progress.
**Read first:** `AGENTS.md`, PRD sections 3 and 7.

## Build (migration first, with RLS and pgTAP tests)
- Tables: `goals` (self-referencing parent, `period_type` year/quarter/month/week, `metric_type` tasks/count/amount/streak, target/current value, status, why), `goal_milestones`, `tasks`, `task_goal_links`
- Composite FKs so a task can only link to a goal in the same workspace
- SQL views: `goal_progress` (computed from linked tasks, children, or metric) and `goal_activity` (latest task completion or metric update per goal) for the 14-day neglect rule
- Goals screen: list grouped by life area, filter by period, progress ring
- Goal detail: hierarchy (year to week), milestones, linked tasks, quick-add task
- Create-goal flow with templates per life area (editable)
- Tasks: create, edit, complete, link to one or more goals

## Do not build
Today screen, planner, habits, reviews, recurring tasks.

## Acceptance
- [ ] Create a year goal, add 3 quarterly milestones, break one into month and week goals
- [ ] Completing linked tasks changes parent progress without manual input
- [ ] A goal with no activity for 14 days appears in the `neglected` list (tested with fixed dates)
- [ ] One task can feed two goals
- [ ] RLS tests cover all four tables
- [ ] Empty, loading and error states on every list

## Paste-ready prompt
> Read AGENTS.md and docs/milestones/M2-goals-tasks.md. Implement M2 only, on branch `m2-goals-tasks`. Write the migration, views and pgTAP tests first and show me the SQL before building UI.
