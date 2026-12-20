# M8: Books (manual)

**Goal:** a reading shelf that tracks progress and what you learned, with no photos or AI yet. v2 adds capture, so design the data now and build only the manual path.
**Read first:** `AGENTS.md`, `docs/milestones/README.md`, PRD sections 6 and 7.
**Branch from:** latest `main` (after M7 is merged).

## Migration (first, with RLS and pgTAP)
- `books`: `title`, `author`, `isbn` nullable, `total_pages int > 0`, `cover_url` nullable, `status` (`want` | `reading` | `finished` | `dropped`), `life_area_id`, `goal_id` nullable (composite FK), `started_on`, `finished_on`, `rating` 1 to 5 nullable, `verdict` nullable
- `reading_sessions`: `book_id` (composite FK), `read_on date`, `page_from`, `page_to`, `minutes` nullable. Constraints: `page_to >= page_from`, `page_to <= total_pages` (checked by trigger against the book)
- `book_notes`: `book_id`, `kind` (`highlight` | `takeaway` | `action` | `ai_summary`), `body`, `page` nullable. `ai_summary` exists for v2 but nothing in M8 creates it
- View `book_progress`: `current_page` (max `page_to`), `percent`, `pages_last_7_days`, `pages_per_day_30d`
- Function `set_book_status`: moving to `finished` sets `finished_on` and, if the book links to a **count-type** goal (M2), increments that goal's `current_value` by 1 **once**; moving away from `finished` reverses it. Idempotent and tested

## Build
- **Books** `/app/books`: shelf grouped by status, add book (manual fields only), progress bar per book
- **Book detail**: log a reading session (pages from and to, date), progress, notes list, add highlight, **takeaway** and **action**, finish flow asks for rating, one-line verdict and one takeaway (required to mark finished, in your own words), link to a goal
- Quick-add: Log reading
- Extend `weekly_stats` (Career, Spiritual and others via the book's life area): `pages_read`, `books_finished`; the review shows the best takeaway of the week (the most recent `takeaway`, unless the book's area is private, then show a count only)
- Dashboard: wire the **Reading** tile (current book, pages this week)
- Flip `books` in `src/lib/navigation.ts`

## v2 hooks (design only, do not build)
Keep `book_notes.page` and `kind` as above, keep `cover_url` nullable, and keep storage paths out of M8. v2 adds `book_captures`, a private bucket and the vision pipeline per PRD section 6.

## Do not build
Photo capture, OCR, AI summaries or quizzes, flashcards, ISBN lookup, barcode scanning, Kindle import, recommendations.

## Acceptance
- [ ] pgTAP: RLS on all 3 tables; session page bounds enforced; finishing a linked count goal increments once and un-finishing reverses it; repeated calls do not double count
- [ ] Log sessions across 3 days; current page, percent and pages per day are correct
- [ ] Finishing requires a takeaway
- [ ] Weekly review shows pages read and books finished
- [ ] Private life-area books never expose note text outside the book screen
- [ ] Empty, loading and error states
- **Gate:** you fully log one real book

## Paste-ready prompt
> Read AGENTS.md, docs/milestones/README.md and docs/milestones/M8-books-manual.md. Implement M8 only on branch `m8-books-manual`, from latest `main`. Write the migration, `set_book_status` and pgTAP tests first and show me the SQL before UI. Do not build capture or AI.
