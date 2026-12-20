# M4: Habits and reflection

**Goal:** daily consistency you can see: habits with streaks, a 30-second evening reflection, and a wins log.
**Read first:** `AGENTS.md`, `docs/milestones/README.md`, PRD sections 3, 5 (flow C) and 7.
**Branch from:** latest `main` (after M3 is merged).

## Migration (first, with RLS and pgTAP)
Timestamp after `20261221000100`. Tables, all with `workspace_id`, timestamps, RLS, composite FKs:
- `habits`: `life_area_id`, `name`, `schedule_type` (`daily` | `weekdays` | `times_per_week`), `weekdays smallint[]` (1 = Monday to 7), `target_per_week` (1 to 7), `is_private`, `active`, `sort_order`. Check constraints so each schedule type has only valid fields
- `habit_logs`: `habit_id`, `log_date date`, `done boolean`, `note`. **Unique `(habit_id, log_date)`**; logging twice updates, never duplicates
- `daily_entries`: `entry_date date`, `did`, `carries_over`, `win`, optional `mood smallint` 1 to 5. Unique `(workspace_id, entry_date)`
- `wins`: `title`, `life_area_id` (nullable), `achieved_on date`, `source` (`manual` | `task` | `goal` | `habit`), `source_id uuid` nullable. Unique `(workspace_id, source, source_id)` where `source_id` is not null, so a task becomes a win once
- View `habit_streaks`: per habit `current_streak`, `longest_streak`, `week_done`, `week_target`

### Streak rules (write these as pgTAP tests with fixed dates)
- `daily`: consecutive days with `done`. `weekdays`: consecutive **scheduled** days; unscheduled days never break it
- `times_per_week`: consecutive ISO weeks (Monday start, same as `weekStart`) that reached `target_per_week`
- **Today never breaks a streak** until the day has ended. A missed yesterday does
- "Today" and "this week" come from the workspace timezone (`Africa/Lagos` default), not the database or browser clock
- Logs in the future are rejected; logs older than 30 days cannot be edited from the UI

## Build
- **Habits page** `/app/habits`: list, create, edit, archive (archive keeps history), streak and "this week x/target", 12-week heatmap (plain CSS grid, no chart library). Habit form defaults `is_private` from the chosen life area; Spiritual defaults to private
- **Today**: replace the Habits slot with habits due today, one-tap check, streak shown, undo allowed. Keep the Follow-ups slot (M6)
- **Evening card on Today** (after 18:00 workspace time, or on demand): did / carries over / one win. Saves under 30 seconds, upsert on `(workspace, entry_date)`. Carry-over text is plain notes; it does not create tasks
- **Wins** `/app/wins`: list newest first, manual add, "Add as win" button on a completed task. Add `wins` to `secondaryNav`
- **Quick-add** on `/app/add`: add Log a win and New habit next to Add task
- Flip `habits` to a real page in `src/lib/navigation.ts`

## Privacy rules
- Private habits are shown normally to the owner, but their names, logs and notes must **never** appear in any aggregate, snapshot or export-for-others. Add a SQL view `habit_stats_public` that excludes `is_private` rows; M5 reads only that view
- Journal text (`daily_entries`) and habit notes are never cached by the service worker and never sent to an AI
- A private habit never auto-creates a win

## Do not build
Weekly review, dashboard, reminders or push notifications, habit categories beyond life area, reflection prompts from AI, mood charts.

## Acceptance
- [ ] pgTAP: RLS on all 4 tables; cross-workspace insert and update fail; duplicate log impossible; streak rules above pass on fixed dates, including a Lagos midnight case
- [ ] Create a daily habit, check it 3 days running, see streak 3; skip a day, see streak reset; `times_per_week` habit counts by week
- [ ] A spiritual habit is private by default and absent from `habit_stats_public`
- [ ] Evening reflection saves in under 30 seconds and re-opening edits the same day's entry
- [ ] A task becomes a win once; clicking twice does not duplicate
- [ ] Empty, loading and error states on Habits, Wins, evening card
- [ ] `pnpm lint typecheck test db:test build test:e2e` all pass
- **Gate:** one real week of habit logging by you

## Paste-ready prompt
> Read AGENTS.md, docs/milestones/README.md and docs/milestones/M4-habits-reflection.md. Implement M4 only on branch `m4-habits-reflection`, from latest `main`. Show me the migration and pgTAP streak tests before building any UI. Reuse the date helpers in `src/features/planning/date-logic.ts`; add new ones there with unit tests.
