# M6: People

**Goal:** the Social area becomes real: remember who matters, and get nudged before a relationship goes quiet.
**Read first:** `AGENTS.md`, `docs/milestones/README.md`, PRD sections 3 and 5 (flow E).
**Branch from:** latest `main` (after M5 is merged).

## Migration (first, with RLS and pgTAP)
- `people`: `name`, `relationship_tag` (`mentor` | `friend` | `peer` | `client` | `family` | `fellowship` | `other`), `contact_rhythm_days int` nullable (7 to 365), `last_contact_at timestamptz` nullable, `next_followup_at date` nullable, `snoozed_until date` nullable, `notes`, `archived_at`
- `interactions`: `person_id` (composite FK), `occurred_at timestamptz`, `kind` (`call` | `message` | `meeting` | `event` | `other`), `note`
- Function `log_interaction(person_id, kind, note, occurred_at)`: inserts the interaction and updates `last_contact_at` to the latest interaction, in one transaction. Deleting the latest interaction must recompute `last_contact_at`
- View `people_due`: a person is due when not archived, not snoozed, and either `next_followup_at <= today` or `last_contact_at + rhythm days <= today`. "Today" comes from the workspace timezone. People with no rhythm and no follow-up date are never due

## Rules
- `notes` and interaction notes are **private by default**: excluded from any export-for-others, AI prompt and weekly snapshot (snapshots hold counts only)
- No contact details beyond name in v1 (no phone, email): keep it a memory aid, not a CRM
- Archiving keeps history; deleting a person deletes interactions (confirm by naming the person)

## Build
- **People** `/app/people`: list with tag filter, "due" first, last contact in plain words ("12 days ago"), search by name
- **Person detail**: edit, rhythm, next follow-up date, timeline of interactions, **Log contact** (one tap plus optional note)
- **Today**: replace the Follow-ups slot with people due today (max 5 shown, link to the rest). Actions: Log contact, Snooze 3 or 7 days, Not now
- **Quick-add**: Add person, Log contact
- Extend `weekly_stats` with `people_contacted_in_rhythm` and `people_overdue` counts for the Social area, and show them in the M5 review and dashboard
- Flip `people` in `src/lib/navigation.ts`

## Do not build
Contact import, birthdays and reminders by SMS or email, message drafting with AI, groups or companies, events (M-later).

## Acceptance
- [ ] pgTAP: RLS on both tables; `log_interaction` updates `last_contact_at`; deleting the latest interaction recomputes it; `people_due` correct on fixed dates including the Lagos midnight case; snooze hides until the date
- [ ] Add 5 people with different rhythms; the right ones appear on Today
- [ ] Logging contact removes the person from Today immediately and resets the timer
- [ ] Social stats appear in the weekly review with counts only
- [ ] Empty, loading and error states
- **Gate:** you log 5 real contacts

## Paste-ready prompt
> Read AGENTS.md, docs/milestones/README.md and docs/milestones/M6-people.md. Implement M6 only on branch `m6-people`, from latest `main`. Write the migration, `log_interaction` and `people_due` with pgTAP tests first and show me the SQL before UI.
