-- pgTAP: M1 signup defaults also apply to accounts that predate the trigger.
begin;
select plan(4);

insert into auth.users (id, email, raw_user_meta_data)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'existing@test.dev', '{"full_name":"Existing User"}');
delete from public.workspace_members where user_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
delete from public.workspaces where owner_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
delete from public.profiles where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
select public.bootstrap_existing_workspace('cccccccc-cccc-4ccc-8ccc-cccccccccccc');

select is((select count(*)::int from public.profiles where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'), 1,
  'backfill creates a profile');
select is((select count(*)::int from public.workspace_members where user_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'), 1,
  'backfill creates one workspace membership');
select is((select count(*)::int from public.life_areas la join public.workspace_members wm on wm.workspace_id = la.workspace_id
  where wm.user_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'), 4,
  'backfill creates the four default life areas');

select public.bootstrap_existing_workspace('cccccccc-cccc-4ccc-8ccc-cccccccccccc');
select is((select count(*)::int from public.workspaces where owner_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'), 1,
  'backfill is safe to rerun');

select * from finish();
rollback;
