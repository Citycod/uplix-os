# M5: Weekly review and dashboard

**Goal:** the feedback loop. Real numbers per life area, then three honest questions. This is the feature that makes growth feel real.
**Read first:** `AGENTS.md`, `docs/milestones/README.md`, PRD sections 3, 4 and 5 (flow D).
**Branch from:** latest `main` (after M4 is merged).

## Migration (first, with RLS and pgTAP)
- `weekly_reviews`: `week_start date` (Monday), `stats_snapshot jsonb`, `went_well`, `avoided`, `change_next`, `completed_at`. Unique `(workspace_id, week_start)`
- `weekly_review_priorities`: `review_id`, `life_area_id`, `title`, `sort_order`, `task_id` nullable. Max 3 per area (enforced in SQL)
- Function `weekly_stats(p_week_start date)` returning one row per life area: `tasks_completed`, `tasks_open_overdue`, `habit_done`, `habit_target`, `goals_moved`, `goals_neglected`, `wins_count`. Built from M2 views, M4 `habit_stats_public` and `wins`
- Function `balance_scores(p_week_start date)`: share of completed effort per area (tasks completed + habit logs done), summing to 100

## Rules
- **Privacy:** `stats_snapshot` stores **counts only**. Never store names, notes or text from private habits or private life areas. Private areas show as numbers in the owner's own review and nowhere else
- Reviews are editable until the end of the following week, then locked
- The snapshot is frozen when the review is saved so past reviews do not change when data changes
- Balance is a prompt for reflection, never a grade: no red or green judgement colours on the bars
- Neglected goal = no task, habit or metric activity in 14 days (reuse the M2 view; do not redefine)

## Build
- **Review** `/app/review`: Sunday flow in 3 steps: (1) stats per area with goals that moved and goals neglected, (2) three questions (went well, avoided, change next week), (3) pick up to 3 priorities per area; they become tasks for next week with optional due dates. Save, then show a summary
- **Past reviews** list and a simple month look-back (reviews completed, strongest and weakest area per week)
- **Dashboard** `/app/dashboard`, in this order: four-area balance bars (this week), neglected goals, streaks and habit completion rate, 3 to 5 goal progress rings, wins (last 5). **Money and Reading tiles are marked slots** for M7 and M8
- Today shows a gentle card on Sunday or Monday if last week has no review
- Flip `review` and `dashboard` in `src/lib/navigation.ts`

## Do not build
AI summaries or insights, push reminders, monthly or quarterly reviews beyond the look-back list, charts library (rings and bars are SVG or CSS), exporting reviews.

## Acceptance
- [ ] pgTAP: RLS on both tables; priorities capped at 3 per area; `weekly_stats` correct on a fixed fixture across two areas; private habit text absent from the snapshot
- [ ] Completing the review creates next week's tasks without duplicates if you save twice
- [ ] Snapshot does not change after you add tasks to a past week
- [ ] Dashboard loads in under 1 second on throttled mobile (measure and record)
- [ ] Balance bars sum to 100 and show a neutral empty state in a brand-new week
- [ ] Empty, loading and error states everywhere
- **Gate:** you complete a real Sunday review

## Paste-ready prompt
> Read AGENTS.md, docs/milestones/README.md and docs/milestones/M5-review-dashboard.md. Implement M5 only on branch `m5-review-dashboard`, from latest `main`. Start with the migration, `weekly_stats` and pgTAP tests on a fixed fixture, and show me the SQL before UI. Counts only in snapshots.
