# M1: Identity and tenancy

**Goal:** sign up, get a private workspace with four life areas, and prove tenant isolation.
**Read first:** `AGENTS.md`, PRD sections 3, 7 (RLS pattern), 8.
**Already drafted:** `supabase/migrations/20261219000100_identity_tenancy.sql` and `supabase/tests/001_tenancy.test.sql`. Review them, run them, fix what fails. Do not weaken the tests.

## Build
- Apply and verify the migration locally (`supabase db reset`, `supabase test db`)
- Email + password sign up, email verification, login, logout, password reset (Supabase Auth)
- Middleware: `/app/*` requires a session, `/login` and `/signup` redirect signed-in users to `/app/today`
- On first sign-in the trigger has already created profile, workspace, owner membership and 4 life areas; load the workspace into a server helper `getCurrentWorkspace()` and never trust a client-sent workspace id
- Settings page: edit name, timezone, currency (NGN default)
- PWA basics: web manifest, icons, standalone display, offline shell page. Service worker caches the shell only
- Generate TypeScript DB types (`supabase gen types`) into `src/lib/supabase/database.types.ts`

## Do not build
Invitations, roles other than owner, workspace switching, billing.

## Acceptance
- [ ] pgTAP tenancy tests pass; user A cannot read, insert into or update user B's rows
- [ ] New user lands on `/app/today` with 4 life areas present (Career, Spiritual, Finance, Social)
- [ ] Unauthenticated request to `/app/*` redirects to `/login`
- [ ] Spiritual and Finance areas are `is_private = true` by default
- [ ] App is installable as a PWA; no user data is in any cache
- [ ] Forms follow AGENTS.md rules (labels, blur-first validation, clear errors)

## Paste-ready prompt
> Read AGENTS.md and docs/milestones/M1-identity-tenancy.md. Implement M1 only, on branch `m1-identity-tenancy`. Start by running the existing migration and pgTAP test and fixing any failure in the migration, not by loosening the test. Then build auth, middleware, settings and PWA basics.
