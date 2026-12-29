-- pgTAP: device subscriptions remain scoped to the owning workspace member.
begin;
select plan(3);

insert into auth.users (id,email) values
 ('12121212-1212-4212-8212-121212121212','push-a@test.dev'),
 ('34343434-3434-4434-8434-343434343434','push-b@test.dev');

create temp table push_test_ids as
select (select id from public.workspaces where owner_id='12121212-1212-4212-8212-121212121212') a_workspace,
       (select id from public.workspaces where owner_id='34343434-3434-4434-8434-343434343434') b_workspace;
grant select on push_test_ids to authenticated;

insert into public.push_subscriptions(workspace_id,user_id,endpoint,p256dh,auth)
select a_workspace,'12121212-1212-4212-8212-121212121212','https://push.example.dev/a','fake-public-key-value-long-enough','fake-auth-value'
from push_test_ids;
insert into public.push_subscriptions(workspace_id,user_id,endpoint,p256dh,auth)
select b_workspace,'34343434-3434-4434-8434-343434343434','https://push.example.dev/b','fake-public-key-value-long-enough','fake-auth-value'
from push_test_ids;

select ok((select relrowsecurity from pg_class where oid='public.push_subscriptions'::regclass),'push subscriptions have RLS enabled');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"12121212-1212-4212-8212-121212121212","role":"authenticated"}',true);
select is((select count(*)::integer from public.push_subscriptions),1,'members can only see their own workspace subscription');
select throws_ok($$insert into public.push_subscriptions(workspace_id,user_id,endpoint,p256dh,auth)
  select b_workspace,'12121212-1212-4212-8212-121212121212','https://push.example.dev/intrusion','fake-public-key-value-long-enough','fake-auth-value'
  from push_test_ids$$,'42501',null,'members cannot register a push endpoint in another workspace');

select * from finish();
rollback;
