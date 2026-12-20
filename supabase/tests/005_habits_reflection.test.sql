-- pgTAP: M4 RLS, privacy, idempotency, timezone, and fixed-date streak rules.
begin;
select plan(30);

insert into auth.users (id,email) values
 ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','a@test.dev'),
 ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','b@test.dev');
create temp table habit_test_ids as
select (select id from public.workspaces where owner_id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') a_workspace,
       (select id from public.workspaces where owner_id='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') b_workspace,
       (select la.id from public.life_areas la join public.workspaces w on w.id=la.workspace_id where w.owner_id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and la.key='career') career_area,
       (select la.id from public.life_areas la join public.workspaces w on w.id=la.workspace_id where w.owner_id='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and la.key='career') b_area,
       (select la.id from public.life_areas la join public.workspaces w on w.id=la.workspace_id where w.owner_id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and la.key='spiritual') spiritual_area;
grant select on habit_test_ids to authenticated;

insert into public.habits(workspace_id,life_area_id,name,schedule_type)
select a_workspace,spiritual_area,'Devotion','daily' from habit_test_ids;
insert into public.habits(workspace_id,life_area_id,name,schedule_type)
select a_workspace,career_area,'Daily reading','daily' from habit_test_ids;
insert into public.habits(workspace_id,life_area_id,name,schedule_type,weekdays)
select a_workspace,career_area,'Weekday walk','weekdays',array[1,3,5]::smallint[] from habit_test_ids;
insert into public.habits(workspace_id,life_area_id,name,schedule_type,target_per_week)
select a_workspace,career_area,'Twice weekly','times_per_week',2 from habit_test_ids;
insert into public.habits(workspace_id,life_area_id,name,schedule_type)
select b_workspace,b_area,'B private habit','daily' from habit_test_ids;

select ok((select is_private from public.habits where name='Devotion'),'spiritual life area forces habit private');
select ok(not (select is_private from public.habits where name='Daily reading'),'career habit defaults public');
select is((select count(*)::int from public.habit_stats_public where life_area_id=(select spiritual_area from habit_test_ids)),0,
  'private spiritual habit is absent from public habit stats');

insert into public.habit_logs(workspace_id,habit_id,log_date,done)
select h.workspace_id,h.id,d::date,true from public.habits h
cross join generate_series(date '2026-12-18',date '2026-12-20',interval '1 day') d where h.name='Daily reading';
insert into public.habit_logs(workspace_id,habit_id,log_date,done)
select h.workspace_id,h.id,date '2026-12-20',true from public.habits h where h.name='Devotion';

-- Fixed-date daily streak fixtures: consecutive, missed yesterday, and today's grace.
insert into public.habits(workspace_id,life_area_id,name,schedule_type)
select a_workspace,career_area,'Missed yesterday','daily' from habit_test_ids;
insert into public.habits(workspace_id,life_area_id,name,schedule_type)
select a_workspace,career_area,'Today grace','daily' from habit_test_ids;
insert into public.habit_logs(workspace_id,habit_id,log_date,done)
select h.workspace_id,h.id,date '2026-12-18',true from public.habits h where h.name='Missed yesterday';
insert into public.habit_logs(workspace_id,habit_id,log_date,done)
select h.workspace_id,h.id,date '2026-12-18',true from public.habits h where h.name='Today grace';
insert into public.habit_logs(workspace_id,habit_id,log_date,done)
select h.workspace_id,h.id,date '2026-12-14',true from public.habits h where h.name='Weekday walk';
insert into public.habit_logs(workspace_id,habit_id,log_date,done)
select h.workspace_id,h.id,date '2026-12-16',true from public.habits h where h.name='Weekday walk';
insert into public.habit_logs(workspace_id,habit_id,log_date,done)
select h.workspace_id,h.id,d::date,true from public.habits h cross join (values(date '2026-12-14'),(date '2026-12-15')) as ds(d) where h.name='Twice weekly';

select is((select current_streak from public.habit_streaks_on(date '2026-12-20') s join public.habits h on h.id=s.habit_id where h.name='Daily reading'),3,
  'daily streak reaches three on three consecutive days');
select is((select longest_streak from public.habit_streaks_on(date '2026-12-20') s join public.habits h on h.id=s.habit_id where h.name='Daily reading'),3,
  'daily longest streak is computed');
select is((select current_streak from public.habit_streaks_on(date '2026-12-20') s join public.habits h on h.id=s.habit_id where h.name='Missed yesterday'),0,
  'a missed yesterday resets daily streak');
select is((select current_streak from public.habit_streaks_on(date '2026-12-19') s join public.habits h on h.id=s.habit_id where h.name='Today grace'),1,
  'unlogged today does not break yesterday streak');
select is((select current_streak from public.habit_streaks_on(date '2026-12-18') s join public.habits h on h.id=s.habit_id where h.name='Weekday walk'),2,
  'unlogged scheduled Friday does not break streak before day ends');
select is((select current_streak from public.habit_streaks_on(date '2026-12-19') s join public.habits h on h.id=s.habit_id where h.name='Weekday walk'),0,
  'missed scheduled Friday resets weekday streak');
select is((select current_streak from public.habit_streaks_on(date '2026-12-20') s join public.habits h on h.id=s.habit_id where h.name='Weekday walk'),0,
  'weekday streak stays reset on an unscheduled weekend');
select is((select current_streak from public.habit_streaks_on(date '2026-12-16') s join public.habits h on h.id=s.habit_id where h.name='Twice weekly'),1,
  'times per week streak counts completed ISO week');
select is((select week_done from public.habit_streaks_on(date '2026-12-16') s join public.habits h on h.id=s.habit_id where h.name='Twice weekly'),2,
  'weekly completion count is reported');
select is((select week_target from public.habit_streaks_on(date '2026-12-16') s join public.habits h on h.id=s.habit_id where h.name='Twice weekly'),2,
  'weekly target is reported');
select is((timestamp '2026-12-20 23:30' at time zone 'UTC' at time zone 'Africa/Lagos')::date,date '2026-12-21',
  'Lagos local day crosses midnight before UTC');

select throws_ok($$insert into public.habit_logs(workspace_id,habit_id,log_date)
select h.workspace_id,h.id,(now() at time zone w.timezone)::date+1 from public.habits h join public.workspaces w on w.id=h.workspace_id where h.name='Daily reading'$$,
  '23514','Habit logs cannot be in the future','future habit logs are rejected');
insert into public.habit_logs(workspace_id,habit_id,log_date,done)
select h.workspace_id,h.id,date '2026-12-19',true from public.habits h where h.name='Today grace';
select throws_ok($$insert into public.habit_logs(workspace_id,habit_id,log_date) select workspace_id,habit_id,log_date from public.habit_logs where log_date=date '2026-12-20' limit 1$$,
  '23505',null,'duplicate log for a habit and day is rejected');

-- Entry upsert key and task-win idempotency key are enforced by unique indexes.
insert into public.daily_entries(workspace_id,entry_date,did) select a_workspace,date '2026-12-20','First' from habit_test_ids;
select throws_ok($$insert into public.daily_entries(workspace_id,entry_date) select a_workspace,date '2026-12-20' from habit_test_ids$$,
  '23505',null,'daily entry is unique per workspace and date');
insert into public.wins(workspace_id,title,achieved_on,source,source_id)
select a_workspace,'Finished task',date '2026-12-20','task','11111111-1111-4111-8111-111111111111'::uuid from habit_test_ids;
select throws_ok($$insert into public.wins(workspace_id,title,achieved_on,source,source_id) select a_workspace,'Finished task',date '2026-12-20','task','11111111-1111-4111-8111-111111111111'::uuid from habit_test_ids$$,
  '23505',null,'task source win can only be recorded once');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}',true);
select is((select count(*)::int from public.habits),6,'A sees only A habits');
select is((select count(*)::int from public.habit_logs),11,'A sees only A habit logs');
select is((select count(*)::int from public.daily_entries),1,'A sees only A daily entries');
select is((select count(*)::int from public.wins),1,'A sees only A wins');
select throws_ok($$insert into public.habit_logs(workspace_id,habit_id,log_date) select b_workspace,(select id from public.habits where name='Daily reading'),date '2026-12-20' from habit_test_ids$$,
  '42501',null,'A cannot insert a log into B workspace');
select throws_ok($$insert into public.habits(workspace_id,life_area_id,name) select b_workspace,b_area,'Intrusion' from habit_test_ids$$,
  '42501',null,'A cannot create a habit in B workspace');
select throws_ok($$insert into public.daily_entries(workspace_id,entry_date) select b_workspace,date '2026-12-20' from habit_test_ids$$,
  '42501',null,'A cannot create an entry in B workspace');
select throws_ok($$insert into public.wins(workspace_id,title,achieved_on) select b_workspace,'Intrusion',date '2026-12-20' from habit_test_ids$$,
  '42501',null,'A cannot create a win in B workspace');
select results_eq($$update public.habits set name='Hacked' where name='B private habit' returning 1$$,$$select 1 where false$$,
  'A cannot update B habit');
select results_eq($$update public.habit_logs set note='Hacked' where habit_id=(select id from public.habits where name='B private habit') returning 1$$,$$select 1 where false$$,
  'A cannot update B habit log');
select results_eq($$update public.daily_entries set did='Hacked' where workspace_id=(select b_workspace from habit_test_ids) returning 1$$,$$select 1 where false$$,
  'A cannot update B daily entry');
select results_eq($$update public.wins set title='Hacked' where workspace_id=(select b_workspace from habit_test_ids) returning 1$$,$$select 1 where false$$,
  'A cannot update B win');

select * from finish();
rollback;
