-- pgTAP: M6 workspace isolation, contact lifecycle, due dates, and Social counts.
begin;
select plan(27);

insert into auth.users (id,email) values
 ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee','people-a@test.dev'),
 ('ffffffff-ffff-ffff-ffff-ffffffffffff','people-b@test.dev');
create temp table people_test_ids as
select (select id from public.workspaces where owner_id='eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee') a_workspace,
       (select id from public.workspaces where owner_id='ffffffff-ffff-ffff-ffff-ffffffffffff') b_workspace,
       (select la.id from public.life_areas la join public.workspaces w on w.id=la.workspace_id
         where w.owner_id='eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee' and la.key='social') social_area,
       (now() at time zone 'Africa/Lagos')::date today;
grant select on people_test_ids to authenticated;

insert into public.people(workspace_id,name,relationship_tag,contact_rhythm_days,next_followup_at,notes)
select a_workspace,'Rhythm contact','friend',30,null,'Private note' from people_test_ids;
insert into public.people(workspace_id,name,relationship_tag,next_followup_at)
select a_workspace,'Follow-up today','mentor',today from people_test_ids;
insert into public.people(workspace_id,name,relationship_tag)
select a_workspace,'No reminder','peer' from people_test_ids;
insert into public.people(workspace_id,name,relationship_tag,contact_rhythm_days,last_contact_at)
select a_workspace,'Lagos boundary','family',7,((today-7)::timestamp + time '23:30') at time zone 'UTC' from people_test_ids;
insert into public.people(workspace_id,name,relationship_tag,next_followup_at,snoozed_until)
select a_workspace,'Snoozed contact','client',today,today+3 from people_test_ids;
insert into public.people(workspace_id,name,relationship_tag,next_followup_at,archived_at)
select a_workspace,'Archived contact','other',today,now() from people_test_ids;
insert into public.people(workspace_id,name,relationship_tag,contact_rhythm_days,last_contact_at)
select a_workspace,'Overdue for stats','fellowship',7,timestamptz '2026-12-01 12:00:00+00' from people_test_ids;
insert into public.people(workspace_id,name,relationship_tag)
select b_workspace,'B private person','friend' from people_test_ids;
insert into public.interactions(workspace_id,person_id,kind,note,occurred_at)
select p.workspace_id,p.id,'message','B private note',now() from public.people p where p.name='B private person';

select ok((select relrowsecurity from pg_class where oid='public.people'::regclass),'people has RLS enabled');
select ok((select relrowsecurity from pg_class where oid='public.interactions'::regclass),'interactions has RLS enabled');
select throws_ok($$insert into public.people(workspace_id,name,contact_rhythm_days) select a_workspace,'Bad rhythm',6 from people_test_ids$$,
  '23514',null,'contact rhythm is constrained to 7 through 365 days');
select throws_ok($$insert into public.people(workspace_id,name,relationship_tag) select a_workspace,'Bad tag','company' from people_test_ids$$,
  '23514',null,'relationship tag uses the supported set');
select throws_ok($$insert into public.interactions(workspace_id,person_id,kind)
select p.b_workspace,(select id from public.people where name='Rhythm contact'),'call' from people_test_ids p$$,
  '23503',null,'composite foreign key rejects cross-workspace interaction');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}',true);
select is((select count(*)::integer from public.people),7,'A can read only A people');
select is((select count(*)::integer from public.people_due),2,'due view includes rhythm and date follow-ups only');
select ok(not exists(select 1 from public.people_due where name in ('Snoozed contact','Archived contact','No reminder')),
  'snoozed, archived, and unconfigured people are not due');
select ok(not exists(select 1 from public.people_due where name='Lagos boundary'),
  'Lagos local date keeps a 23:30 UTC contact from becoming due a day early');
select throws_ok($$insert into public.people(workspace_id,name) select b_workspace,'Intrusion' from people_test_ids$$,
  '42501',null,'A cannot create a person in B workspace');
select results_eq($$update public.people set notes='Changed' where name='B private person' returning 1$$,$$select 1 where false$$,
  'A cannot update B person');
select throws_ok($$insert into public.interactions(workspace_id,person_id,kind) select b_workspace,(select id from public.people where name='Rhythm contact'),'call' from people_test_ids$$,
  '42501',null,'interaction RLS rejects writes into another workspace');
select throws_ok($$select public.log_interaction((select id from public.people where name='B private person'),'call',null,now())$$,
  '42501','Workspace membership required','log_interaction rejects another workspace');

select public.log_interaction((select id from public.people where name='Rhythm contact'),'call','First private log',timestamptz '2026-12-15 10:00:00+00');
select is((select last_contact_at from public.people where name='Rhythm contact'),timestamptz '2026-12-15 10:00:00+00',
  'log_interaction inserts the interaction and updates last_contact_at');
select public.log_interaction((select id from public.people where name='Rhythm contact'),'message',null,timestamptz '2026-12-16 10:00:00+00');
select is((select last_contact_at from public.people where name='Rhythm contact'),timestamptz '2026-12-16 10:00:00+00',
  'newer interaction becomes last_contact_at');
delete from public.interactions where person_id=(select id from public.people where name='Rhythm contact')
  and occurred_at=timestamptz '2026-12-16 10:00:00+00';
select is((select last_contact_at from public.people where name='Rhythm contact'),timestamptz '2026-12-15 10:00:00+00',
  'deleting the latest interaction recomputes last_contact_at');
select is((select people_contacted_in_rhythm from public.weekly_stats(date '2026-12-14') where life_area_id=(select social_area from people_test_ids)),1,
  'weekly stats count the contact made within its rhythm');
select is((select people_overdue from public.weekly_stats(date '2026-12-14') where life_area_id=(select social_area from people_test_ids)),2,
  'weekly stats count overdue people in the Social area');
select ok((select count(*)=4 from public.weekly_stats(date '2026-12-14')),'weekly stats retain one row per life area');
select public.log_interaction((select id from public.people where name='Follow-up today'),'call','Checked in',now());
select is((select next_followup_at from public.people where name='Follow-up today'),null,'logging contact clears the scheduled follow-up');
select ok(not exists(select 1 from public.people_due where name='Follow-up today'),'logging contact removes a person from Today immediately');
select public.log_interaction((select id from public.people where name='Snoozed contact'),'message','Reached out',now());
select is((select snoozed_until from public.people where name='Snoozed contact'),null,'logging contact clears a prior snooze');
select public.save_weekly_review(date '2026-12-14','','','');
select ok(not exists(
  select 1 from public.weekly_reviews r cross join lateral jsonb_array_elements(r.stats_snapshot) entry
  where r.week_start=date '2026-12-14' and not (entry.value ?& array['people_contacted_in_rhythm','people_overdue'])
), 'review snapshots include only count fields with the M6 Social metrics');
select is((select (entry.value->>'people_contacted_in_rhythm')::integer
  from public.weekly_reviews r cross join lateral jsonb_array_elements(r.stats_snapshot) entry
  where r.week_start=date '2026-12-14' and entry.value->>'life_area_id'=(select social_area::text from people_test_ids)),1,
  'Social contact count is saved in the weekly snapshot');
select is((select (entry.value->>'people_overdue')::integer
  from public.weekly_reviews r cross join lateral jsonb_array_elements(r.stats_snapshot) entry
  where r.week_start=date '2026-12-14' and entry.value->>'life_area_id'=(select social_area::text from people_test_ids)),1,
  'Social overdue count is saved in the weekly snapshot');
select ok(not exists(select 1 from public.weekly_reviews where stats_snapshot::text like '%Private note%'),
  'private people notes are not copied into weekly review data');
select is((select count(*)::integer from public.interactions),3,'A sees only their private interaction history');

select * from finish();
rollback;
