# M9: Harden v1

**Goal:** make v1 safe to trust with real data. No new features.
**Read first:** `AGENTS.md`, `docs/milestones/README.md`, PRD sections 2 (v1 checklist) and 8.
**Branch from:** latest `main` (after M8 is merged).

## Build and verify
**Security and data**
- pgTAP **RLS audit test**: every table in `public` has RLS enabled and at least one policy for each operation it supports; fails the build if a new table forgets RLS
- Confirm `workspace_members` and `audit_logs` cannot be written by clients; confirm no function with `security definer` lacks `set search_path = ''`
- Auth rate limits and password rules reviewed; service-role key only on the server (grep the client bundle)
- **Export** in Settings: JSON and CSV per module, generated on the server for the signed-in owner, includes private data because it is your own, not stored after download
- **Delete account** in Settings: named confirmation, removes all workspace data and the auth user; test that no rows remain
- **Backups**: daily backups on, plus a documented and **tested restore** into a scratch project

**Quality**
- Accessibility pass to WCAG AA: keyboard path through every flow, visible focus, labels on inputs, contrast, reduced motion; fix findings
- Performance: Today, Dashboard and Goals under 1 second on throttled mobile; list queries indexed (check `explain` on the 5 heaviest)
- States: every list and form has loading, empty and error states; error copy never blames the user and offers a recovery
- **PWA**: installs on Android and desktop; offline shell page works; DevTools Cache Storage and IndexedDB contain **no** user data (add an automated check)
- **E2E (Playwright)** covers: sign up and workspace bootstrap, create goal and task, Today Top 3 and rollover, habit check-in and streak, evening reflection, weekly review, add person and log contact, add transaction and monthly summary, log a book session. Desktop and mobile
- Timezone: all day logic re-tested around midnight in `Africa/Lagos`

## Do not build
Anything new. Park ideas in an issue labelled `v2`.

## Acceptance
- [ ] The v1 acceptance checklist in PRD section 2 is fully ticked, each item with a link to a test or a manual check note
- [ ] CI green: lint, typecheck, unit, pgTAP, build, e2e
- [ ] Restore test completed and written down in `docs/ops.md`
- [ ] Export and delete verified on a test account
- [ ] No known high-severity issue open
- **Gate:** two weeks of daily use with no data loss and no cross-workspace leak

## Paste-ready prompt
> Read AGENTS.md, docs/milestones/README.md and docs/milestones/M9-harden-v1.md. Implement M9 only on branch `m9-harden-v1`, from latest `main`. No new features. Start with the RLS audit pgTAP test and report every table it flags before fixing anything.
