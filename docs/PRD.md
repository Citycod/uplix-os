# UPLIX OS: Personal Growth PRD v2

Dec 19, 2026 · @Edudje wisdom

UPLIX OS is a private growth system for one person first: it turns 2027 goals in career, spiritual life, finance and social life into daily actions, then makes you review honestly what moved and what you neglected.

## 1. Vision and principles

**Who it is for (now):** you, 22, turning 23 in July 2027, building Uplix as a developer and creator in Lagos. **Who it is for (later):** freelancers and young professionals with the same fragmentation problem.

**The problem it solves:** many ambitions, no single place that connects them to today’s actions, and no honest feedback loop. You said you have grown but don’t feel it. The app must make progress visible.

**Principles**

1. **Growth loop first.** Goals, plan, today, review. If this loop isn’t used daily, nothing else matters.
2. **Four life areas, always visible.** Career, Spiritual, Finance, Social. The dashboard shows balance across them, so one area can’t silently starve.
3. **Evidence over feelings.** Weekly reviews pull real data (tasks done, habits kept, pages read, posts published) before asking you to reflect.
4. **Small daily surface.** The Today screen is the product. It should take under 60 seconds to know what to do.
5. **Private by default.** Journal, spiritual notes and finances are never shared or cached offline.
6. **SaaS-ready, not SaaS-first.** Keep `workspace_id` and RLS now. Skip billing, teams and onboarding polish until the private version is used for a month.

**What changed from PRD v1**

| Topic | v1 | v2 (this doc) |
| --- | --- | --- |
| Core purpose | Life + business OS | Personal growth, 4 life areas |
| Social life | Events only | People module + follow-up nudges |
| Reading | Basic tracker | Book tracker with photo capture and learnings |
| Finance in first release | Personal + business + budgets | Personal only (income, expenses, savings) |
| Client invoicing | Release 1 | v2, after the growth loop works |
| Google Calendar sync | Early | Later; `.ics` export first |
| Commercial features | Planned early | Deferred |

## 2. Release plan

Ship in four releases. Each one must be usable on its own, and you use it for about two weeks before starting the next.

| Release | Theme | Contents | Gate to move on |
| --- | --- | --- | --- |
| **v1** | Growth core | Auth, workspace, 4 life areas, goals with year to day breakdown, tasks, Today, habits and streaks, daily reflection, weekly review, People, personal finance, Books (manual) | You open Today 5 days out of 7 for 2 weeks |
| **v2** | Work and reading | Clients, projects, invoices (PDF), payments, book photo capture with AI notes, wins log | One real client tracked end to end |
| **v3** | Visibility and opportunities | Content Studio (4 platforms), events, `.ics` export, notifications (PWA push) | 2 posts a week logged for a month |
| **Later** | Intelligence and scale | Google Calendar sync, AI weekly insights, business finance reports, team workspaces, billing | Real demand from other users |

**v1 acceptance checklist**

- [ ] Register, verify email, land in a personal workspace with 4 default life areas
- [ ] Create an annual goal, add quarterly milestones, break into monthly and weekly targets
- [ ] Link tasks to goals; one task can feed more than one goal
- [ ] Today shows top 3 priorities, carry-over tasks and habits due
- [ ] Habits have streaks; spiritual habits are private
- [ ] Daily reflection saves in under 30 seconds
- [ ] Weekly review auto-fills stats per life area, then asks 3 questions
- [ ] Dashboard flags goals with no activity for 14 days
- [ ] People list with last contact date and next follow-up reminder
- [ ] Personal income, expenses, savings goal, monthly summary
- [ ] Books: add a book, log pages read, write takeaways manually
- [ ] Installable as a PWA; no financial or journal data cached offline
- [ ] Cross-workspace access tests pass

## 3. The four growth areas

Each area gets goals, habits, tasks and its own weekly review question. The same goal engine powers all four; only the metrics and privacy rules differ.

| Area | What you track | Example 2027 goal | Metric type | Weekly review question | Privacy |
| --- | --- | --- | --- | --- | --- |
| Career | Posts, Head Talks, skills studied, clients closed, events/talks, books on craft | 50 posts, 30 Head Talks, 3 case studies, 1 talk | Count and milestones | What did I ship publicly? | Normal |
| Spiritual | Daily devotion, reading, fellowship duties, reflections | Daily devotion streak, finish one book on faith | Streak and habit rate | Where was I consistent, where did I drift? | Private, never in summaries or exports |
| Finance | Income, expenses, savings, money owed to you | Reach a savings target by Dec 2027 | Amount and rate | What came in, what went out, what is the gap? | Private, never cached offline |
| Social | People, last contact, follow-ups, events attended, relationships | Meet 1 new professional a month; monthly check-in with key people | Count and recency | Who did I invest in this week? | Private notes |

**Goal hierarchy**

A goal has a period (year, quarter, month, week). A child goal rolls up into its parent. Tasks attach to any level, and one task can support several goals.

1. Year goal: *Build a recognised personal brand*
2. Quarter milestone: *Establish a posting rhythm*
3. Month target: *8 posts, 4 Head Talks*
4. Week action: *Record 1 Head Talk, publish 2 posts*
5. Today task: *Record the Next.js lesson*

**Progress rules**

- Progress is computed from children (completed tasks, milestones, metric value), never typed by hand, unless the goal is a pure measure (savings amount, books finished).
- A goal is *neglected* if no linked task, habit log or metric update in 14 days. The dashboard lists these first.
- Balance score: share of this week’s completed effort per life area, shown as four bars. It’s a prompt for reflection, not a grade.

## 4. Screens, navigation and UX direction

Mobile first, because you will check Today on your phone. Desktop gets a sidebar; mobile gets a 5-item bottom bar: Today, Goals, Add (+), Review, More.

| Route | Screen | Release | Purpose |
| --- | --- | --- | --- |
| `/app/today` | Today (home) | v1 | Top 3 priorities, tasks, habits due, quick reflection |
| `/app/dashboard` | Dashboard | v1 | Four-area balance, neglected goals, streaks, upcoming |
| `/app/goals` and `/app/goals/[id]` | Goals | v1 | Hierarchy, progress, linked tasks |
| `/app/planner` | Planner | v1 | Week view and month view |
| `/app/habits` | Habits | v1 | Streaks, heatmap, private flag |
| `/app/review` | Weekly review | v1 | Auto stats, 3 questions, next week priorities |
| `/app/people` and `/app/people/[id]` | People | v1 | Contacts, last contact, follow-ups, notes |
| `/app/finance` | Finance | v1 | Accounts, transactions, savings goal, monthly summary |
| `/app/books` and `/app/books/[id]` | Books | v1 (manual), v2 (photo) | Shelf, progress, takeaways |
| `/app/clients`, `/app/projects`, `/app/invoices` | Client work | v2 | CRM, delivery, invoices, payments |
| `/app/content` | Content Studio | v3 | Pipeline across 4 platforms |
| `/app/events` | Events | v3 | Saved events, registration, notes |
| `/app/settings` | Settings | v1 | Profile, life areas, privacy, export |

**Today screen layout (top to bottom)**

1. Greeting, date, current week number of the year
2. **Top 3** priorities (pinned, tap to complete)
3. Habits due today, one-tap check, streak shown
4. Other tasks, with the goal each one feeds
5. People to follow up today
6. Evening card: *What did I do today? What carries over?* (30 seconds)

**Dashboard layout**

1. Four-area balance bars for this week (Career, Spiritual, Finance, Social)
2. Neglected goals (no activity in 14 days)
3. Streaks and habit completion rate
4. Goal progress rings, 3 to 5 active
5. Money this month: income, spend, savings progress
6. Reading: current book and pages this week
7. Wins log: the last 5 things you completed

**Design direction**

- **Look:** calm, dark-first with light mode, one accent colour. Think Linear and Things 3, not a busy dashboard.
- **Components:** shadcn/ui, 4/8 px spacing, one type scale, Inter or Geist.
- **Colour per area:** a fixed hue per life area (4 hues) used for chips and bars, so area is recognisable at a glance.
- **Touch:** targets at least 44 px, bottom-sheet forms on mobile, swipe to complete a task.
- **States:** every list has loading, empty (with one clear action) and error states.
- **Accessibility:** visible focus rings, labelled inputs, contrast at WCAG AA, reduced-motion respected.
- **Speed:** quick-add (`+`) creates a task, habit log, expense, or note in two taps from anywhere.

## 5. Core user flows

**A. Onboarding (under 3 minutes)**

1. Sign up, verify email
2. Workspace is created with 4 default life areas
3. Pick timezone and currency (NGN)
4. Add one goal per area (templates offered, all editable)
5. Add 1 to 3 daily habits
6. Land on Today

**B. Create a year goal**

1. Goals, then New goal
2. Title, life area, why it matters, target and unit, deadline
3. Add 3 to 4 quarterly milestones
4. App suggests monthly targets for the current quarter; accept or edit
5. Add this week’s actions as tasks; they appear on Today

**C. Daily loop**

1. Morning: open Today, pick top 3
2. During the day: tick tasks and habits, quick-add anything new
3. Evening: 30-second reflection (what I did, what carries over, one win)
4. Unfinished tasks roll to tomorrow once, never duplicated; after 3 rolls the app asks: do it, reschedule, or drop?

**D. Weekly review (Sunday, 15 minutes)**

1. App shows stats per life area: tasks done, habits kept, pages read, posts published, money in and out
2. App lists goals that moved and goals that were neglected
3. You answer: What went well? What did I avoid? What do I change next week?
4. Pick 3 priorities for next week per area at most; they seed the planner
5. Review is saved and feeds the monthly view

**E. Social follow-up**

1. Add a person with a relationship tag (mentor, friend, peer, client, family, fellowship)
2. Set a desired contact rhythm (for example every 30 days)
3. When the rhythm is exceeded, they appear on Today as a follow-up
4. After you reach out, log it with a one-line note; the timer resets

**F. Record money (personal)**

1. Quick-add, then Income or Expense
2. Amount, account, category, date (default today), note
3. Savings goal progress and monthly summary update instantly

**G. Read a book (v1 manual, v2 with photos)**

1. Add a book with title, author, total pages
2. Log pages read after a session
3. Write takeaways and one action you will take
4. Mark finished; it appears on the dashboard and in the weekly review

## 6. Reading Tracker: snap a page, track what you learn

In v1 the Books module works manually. In v2 you photograph a page and the app reads it, logs your progress, and helps you capture what you learned. The data model is built in v1 so v2 only adds capture and AI.

**How it works**

1. **Add a book.** Type it, or photograph the cover or ISBN barcode. The app looks up title, author and page count (Google Books or Open Library) and you confirm.
2. **Snap a page.** On the book screen, tap *Capture* and photograph the page you finished (or a passage you want to keep).
3. **Extract.** The server sends the image to a vision model, which returns: the page number, the printed text, and the chapter heading if visible.
4. **Progress updates.** The detected page number sets your current page. You can correct it. Percent complete and pages per day are recalculated.
5. **Capture learnings.** From the extracted text you can highlight lines, then tap *Summarise* for 3 to 5 key ideas in your own reading context, or *Quiz me* for flashcard-style questions.
6. **Write your takeaway.** You always add one sentence in your own words and one action. The AI summary is a draft, never the final note.
7. **Link it to a goal.** A book can feed a goal (for example, *finish 12 books in 2027* or *read one book on faith*). Finishing it advances the goal.
8. **Weekly review.** Pages read, books finished, and your best takeaway of the week appear automatically.

**Reading data per book**

| Item | Example |
| --- | --- |
| Status | Want to read, Reading, Finished, Dropped |
| Life area | Career, Spiritual, Finance, Social |
| Progress | Current page, total pages, percent, started date, finish date |
| Reading sessions | Date, pages from and to, minutes (optional) |
| Captures | Photo, extracted text, page number, chapter |
| Notes | Highlights, AI summary draft, your takeaway, action item |
| Review | Rating and one-line verdict when finished |

**Design and engineering rules**

- **Privacy and copyright.** Page photos and extracted text are private to your workspace, stored in a private bucket, and never shared, published or used to build a public library. Keep extracted text per capture short (a page or a passage), because the purpose is your personal notes, not copying books.
- **Server-side only.** Image processing and AI calls happen on the server so API keys never reach the browser.
- **Treat page text as data.** Text read from a photo must never be able to instruct the AI or the app. Summaries are generated from it with a fixed system prompt.
- **Compress before upload.** Resize to about 1600 px on the longest side on the phone, then upload. Faster on Nigerian mobile data and cheaper to process.
- **Offline friendly.** If you’re offline, the photo queues locally and uploads later. Only the queued image is stored, nothing else is cached.
- **Cost control.** Limit captures per day, process one image at a time, and keep the AI summary optional (button, not automatic).
- **Correctness.** OCR can be wrong. Show the extracted text next to the photo, let you edit it, and mark the page number as *detected* until you confirm.
- **Delete means delete.** Removing a capture deletes the photo, extracted text and derived notes.

**Out of scope for now**

Importing from Kindle, audiobook progress, social reading feeds, and recommendation engines.

## 7. Database schema (PostgreSQL on Supabase)

**Conventions:** UUID primary keys. Every owned table has `workspace_id`, `created_at`, `updated_at`. Money is `bigint` in minor units (kobo). Dates without time are `date`; exact moments are `timestamptz`. Every table has Row Level Security on.

| Group | Table | Key columns | Release |
| --- | --- | --- | --- |
| Identity | `profiles` | id (= auth user), full\_name, timezone | v1 |
| Identity | `workspaces` | name, owner\_id, default\_currency, timezone | v1 |
| Identity | `workspace_members` | workspace\_id, user\_id, role (owner only for now) | v1 |
| Growth | `life_areas` | name, key (career, spiritual, finance, social, custom), color, is\_private, sort\_order | v1 |
| Growth | `goals` | life\_area\_id, parent\_goal\_id, title, why, period\_type (year, quarter, month, week), start\_date, due\_date, status, metric\_type (tasks, count, amount, streak), target\_value, current\_value, unit | v1 |
| Growth | `goal_milestones` | goal\_id, title, due\_date, status, completed\_at | v1 |
| Planning | `tasks` | title, notes, status, priority, due\_date, estimate\_min, completed\_at, roll\_count, is\_top3\_for (date) | v1 |
| Planning | `task_goal_links` | task\_id, goal\_id | v1 |
| Habits | `habits` | life\_area\_id, name, frequency\_rule, target\_per\_week, is\_private, active | v1 |
| Habits | `habit_logs` | habit\_id, log\_date, done, note | v1 |
| Reflection | `daily_entries` | entry\_date, did, carries\_over, win, mood (optional) | v1 |
| Reflection | `weekly_reviews` | week\_start, stats\_snapshot (jsonb), went\_well, avoided, change\_next, next\_priorities | v1 |
| Reflection | `wins` | title, life\_area\_id, achieved\_on, source (manual, task, goal, book) | v1 |
| Social | `people` | name, relationship\_tag, contact\_rhythm\_days, last\_contact\_at, next\_followup\_at, notes (private) | v1 |
| Social | `interactions` | person\_id, occurred\_at, kind, note | v1 |
| Finance | `financial_accounts` | name, type (cash, bank, wallet, savings), currency\_code, opening\_balance\_minor | v1 |
| Finance | `finance_categories` | name, kind (income, expense) | v1 |
| Finance | `transactions` | account\_id, category\_id, kind (income, expense, transfer), amount\_minor, currency\_code, occurred\_on, note, transfer\_to\_account\_id, invoice\_payment\_id (nullable) | v1 |
| Finance | `savings_goals` | name, target\_minor, currency\_code, target\_date, linked\_account\_id | v1 |
| Reading | `books` | title, author, isbn, total\_pages, cover\_url, status, life\_area\_id, goal\_id (nullable), started\_on, finished\_on, rating, verdict | v1 |
| Reading | `reading_sessions` | book\_id, read\_on, page\_from, page\_to, minutes | v1 |
| Reading | `book_notes` | book\_id, kind (highlight, takeaway, action, ai\_summary), body, page | v1 |
| Reading | `book_captures` | book\_id, storage\_path, detected\_page, confirmed\_page, extracted\_text, status (queued, processing, done, failed) | v2 |
| Reading | `book_flashcards` | book\_id, question, answer, due\_at | v2 |
| Work | `clients`, `projects`, `project_milestones`, `deliverables` | client details, budget\_minor, deadlines, delivery status | v2 |
| Work | `invoices`, `invoice_items`, `invoice_payments` | invoice\_number, totals, status, payment amount and date | v2 |
| Content | `content_items`, `content_platforms`, `content_metrics` | pillar, status, scheduled\_at, published\_url, views | v3 |
| Events | `events` | title, starts\_at, location, mode, is\_free, registration\_url, registration\_status, attendance\_status, notes | v3 |
| System | `attachments`, `notifications`, `audit_logs` | file metadata, reminders, change log for money records | v1 and v2 |

**Integrity rules**

- **Workspace safety.** Child tables reference parents with composite keys `(workspace_id, id)`, so a task can never link to a goal in another workspace.
- **One payment link, one direction.** `invoice_payments` is the source of truth. A matching income row in `transactions` references it through `invoice_payment_id`. Create both inside one database function so they commit together and can’t double count.
- **Transfers** move money between accounts and never count as income or expense.
- **Invoice numbers** come from a per-workspace counter row, locked during insert, with a unique constraint on `(workspace_id, invoice_number)`.
- **Progress** for task-based goals is computed in a SQL view from linked tasks and children, not stored by hand.
- **Neglected goals** come from a view: latest of task completion, habit log or metric update per goal, compared with 14 days.
- **Streaks** are computed from `habit_logs` in a view, in the user’s timezone.
- **Private areas.** `life_areas.is_private` and `habits.is_private` exclude records from AI prompts, exports to others and weekly-review summaries shown outside the app.

**RLS pattern (every owned table)**

```sql
create function public.is_workspace_member(p_workspace_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = (select auth.uid())
  );
$$;

alter table public.goals enable row level security;

create policy goals_select on public.goals for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy goals_insert on public.goals for insert to authenticated
  with check (public.is_workspace_member(workspace_id));
create policy goals_update on public.goals for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy goals_delete on public.goals for delete to authenticated
  using (public.is_workspace_member(workspace_id));
```

This is the starting pattern. Add database tests that prove a member of workspace A cannot read or write workspace B’s rows.

## 8. Architecture, security and privacy

One Next.js app and one Postgres database, split into feature modules. No microservices.

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js (App Router), TypeScript | Server Components for data pages, Client Components for interaction |
| UI | Tailwind CSS, shadcn/ui | Fixed design tokens, dark and light |
| Forms and validation | React Hook Form, Zod | Same Zod schema on client and server |
| Data | Supabase Postgres, Auth, Storage, RLS | Migrations in the repo, never edited in the dashboard |
| Mutations | Server Actions; Route Handlers for webhooks and uploads | Every action checks workspace membership |
| Charts | Recharts | Progress rings, balance bars, heatmap |
| PDF (v2) | React PDF | Invoices |
| AI (v2) | Claude API, server-side only | Page reading, summaries, flashcards, weekly insights |
| Notifications (v3) | Web Push via service worker | Habit reminders, follow-ups |
| Hosting | Vercel + Supabase | Separate dev and production projects |
| Testing | Vitest, Playwright, Supabase DB tests | RLS tests are release blockers |

**Folder layout:** `src/app` for routes, `src/features/<module>` (goals, planning, habits, people, finance, books, reviews) each with its own components, actions, queries and schemas, `src/lib` for shared helpers, `supabase/migrations` and `supabase/tests`.

**Security rules**

- RLS on every table; membership checked again in server code
- Service-role key only on the server, never in client bundles
- Zod validation on every mutation; rate limits on auth and upload endpoints
- Private storage buckets; signed URLs that expire in minutes
- Audit log for finance and invoice changes
- Encrypted storage for any future OAuth tokens (Google Calendar)
- Data export (JSON and CSV) and full account deletion from Settings
- Daily backups on, and a restore test before you trust it with real data

**Privacy rules for your most personal data**

- Spiritual notes, journal text, people notes and finance data are marked private and excluded from AI prompts unless you press a button that sends one specific item
- The service worker caches the app shell only: no finance, journal, people, spiritual or book-photo data offline
- AI calls never include your name, email or other identifiers beyond the text you chose to send

**PWA basics:** web manifest, icons, standalone display, install prompt, offline shell page, connection indicator. Push notifications arrive in v3.

## 9. Phased implementation plan

Build in small milestones. After each one, the app must run, pass its tests, and be usable. Do not ask an AI coding agent to build everything in one prompt.

| Milestone | Build | Done when | Rough effort |
| --- | --- | --- | --- |
| M0 Foundation | Repo, Next.js, Tailwind, shadcn, Supabase projects (dev and prod), CI, env setup, design tokens | App deploys to Vercel with a styled shell | 2 to 3 days |
| M1 Identity and tenancy | Auth, profile, workspace, membership, default life areas, RLS helper, first RLS tests, protected routes, PWA manifest | Two test users cannot see each other’s data | 4 to 5 days |
| M2 Goals and tasks | Life areas, goal CRUD with hierarchy, milestones, tasks, task-goal links, progress and neglect views | You can create a year goal and see it roll down to tasks | 5 to 7 days |
| M3 Today and planner | Today screen, top 3, carry-over logic, week and month planner, quick-add | You plan a real day in under 60 seconds | 4 to 5 days |
| M4 Habits and reflection | Habits, logs, streaks, private flag, daily entry, wins log | A week of real habit logging works | 3 to 4 days |
| M5 Weekly review and dashboard | Stats snapshot, review form, four-area balance, neglected goals, rings | First real Sunday review completed | 4 to 5 days |
| M6 People | People, interactions, rhythm, Today follow-ups | You log 5 real contacts | 3 days |
| M7 Personal finance | Accounts, categories, transactions, transfers, savings goal, monthly summary, tests for transfers and totals | Monthly summary matches your records | 4 to 5 days |
| M8 Books (manual) | Books, sessions, notes, goal link, shelf, review integration | You finish logging one real book | 3 days |
| M9 Harden v1 | Empty and error states, accessibility pass, performance, export, backups, PWA install, e2e tests | v1 acceptance checklist is fully ticked | 3 to 4 days |
| Use it | Two weeks of daily use, fix friction only | Gate in section 2 passed | 2 weeks |
| V2 work | Book capture and AI notes, then clients, projects, invoices, payments | One client end to end; one book captured | 3 to 4 weeks |
| V3 work | Content Studio, events, `.ics`, push notifications | Posting rhythm tracked for a month | 3 to 4 weeks |

The effort column is a planning guess for one developer working part-time alongside client work. Adjust after M2 when you know your real speed.

**Working method with an AI coding agent**

1. Give it one milestone at a time with this document attached
2. Ask for migrations and RLS first, then server code, then UI
3. Require tests with each milestone, and run them yourself
4. Review the diff; reject features not in the milestone
5. Commit at each green milestone

**Build rules**

- Schema changes only through migrations
- No feature outside the current milestone
- Money arithmetic only in integer minor units
- Every list page has loading, empty and error states
- No `any` in TypeScript; Zod schemas shared between forms and server actions

## 10. Success metrics, risks and next step

The app works if you use it daily and the numbers show you moving in all four areas.

| Question | Measure | Target after 90 days of use |
| --- | --- | --- |
| Do I use it? | Days per week Today is opened | 5 of 7 |
| Am I consistent? | Habit completion rate, longest streak | 70 percent or more |
| Am I reflecting? | Weekly reviews completed | 10 of 13 weeks |
| Is it balanced? | Areas with activity each week | 3 of 4 or more |
| Am I following through? | Neglected goals older than 14 days | Fewer than 2 |
| Am I learning? | Pages read, books finished, takeaways written | 1 book per month |
| Am I building relationships? | People contacted within their rhythm | 80 percent |
| Am I improving financially? | Savings rate, money logged weeks | Logged 12 of 13 weeks |

**Risks and responses**

| Risk | Why it matters | Response |
| --- | --- | --- |
| Building forever, using never | Matches the pattern of many projects at once | Hard milestone gates; start using it after M3 with real goals |
| Scope creep into SaaS | Billing and teams eat months | Defer everything in the Later column until real demand |
| Too much input effort | Tracking fatigue kills habits | Quick-add, defaults, 60-second Today, optional fields |
| Money logic bugs | Wrong balances destroy trust | Integer money, DB functions, tests for transfers and payments |
| Leaking private data | Spiritual, journal and finance data are sensitive | RLS tests, private flags, no offline cache, no AI by default |
| AI cost and errors in book capture | OCR can misread; calls cost money | Daily capture limit, editable text, AI is a button |
| Rewards missing | You said you don’t feel your growth | Wins log, weekly stats, monthly look-back in the review |

**Next step**

Start M0 and M1: repository, Supabase projects, authentication, workspace, RLS and the first tenancy tests. The next deliverable is a milestone build spec with ready-to-paste prompts for M0 to M3, plus the first migrations.
