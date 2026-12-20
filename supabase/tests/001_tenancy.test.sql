-- pgTAP: tenant isolation for M1. Run with: npx supabase test db
begin;
select plan(14);

-- Two users; the signup trigger creates their workspaces and life areas.
insert into auth.users (id, email)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@test.dev'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@test.dev');

-- Remember B's workspace and one of B's life areas (readable by the test roles).
create temp table ids as
select
  (select id from public.workspaces where owner_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') as b_workspace,
  (select la.id from public.life_areas la
     join public.workspaces w on w.id = la.workspace_id
    where w.owner_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and la.key = 'career') as b_area;
grant select on ids to authenticated, anon;

-- Signup bootstrap
select is(
  (select count(*)::int from public.life_areas la
     join public.workspaces w on w.id = la.workspace_id
    where w.owner_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  4, 'signup creates 4 life areas');

select is(
  (select count(*)::int from public.life_areas la
     join public.workspaces w on w.id = la.workspace_id
    where w.owner_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and la.is_private),
  2, 'spiritual and finance are private by default');

-- Act as user A
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

select is((select count(*)::int from public.workspaces), 1,
  'A sees exactly one workspace');

select is(
  (select count(*)::int from public.profiles
    where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  0, 'A cannot read B''s profile');

select is(
  (select count(*)::int from public.workspace_members
    where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  0, 'A cannot read B''s membership');

select is((select count(*)::int from public.life_areas), 4,
  'A sees only their own 4 life areas');

select is(
  (select count(*)::int from public.life_areas where workspace_id = (select b_workspace from ids)),
  0, 'A cannot read B''s life areas');

select throws_ok(
  $$insert into public.life_areas (workspace_id, key, name)
    values ((select b_workspace from ids), 'custom', 'Intruder')$$,
  '42501', null, 'A cannot insert into B''s workspace');

select results_eq(
  $$update public.life_areas set name = 'Hacked'
      where id = (select b_area from ids) returning 1$$,
  $$select 1 where false$$,
  'A cannot update B''s life area');

select results_eq(
  $$update public.workspaces set name = 'Hacked'
      where id = (select b_workspace from ids) returning 1$$,
  $$select 1 where false$$,
  'A cannot update B''s workspace');

select results_eq(
  $$delete from public.life_areas
      where id = (select b_area from ids) returning 1$$,
  $$select 1 where false$$,
  'A cannot delete B''s life area');

select throws_ok(
  $$insert into public.workspace_members (workspace_id, user_id, role)
    values ((select b_workspace from ids), 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner')$$,
  '42501', null, 'A cannot join B''s workspace directly');

select throws_ok(
  $$insert into public.workspaces (name, owner_id)
    values ('Rogue', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  '42501', null, 'clients cannot create workspaces directly');

-- Anonymous visitor
reset role;
set local role anon;
select is((select count(*)::int from public.life_areas), 0,
  'anon sees no life areas');

select * from finish();
rollback;
