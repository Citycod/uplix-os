-- pgTAP: M3 Top 3 and carry-over access rules.
begin;
select plan(8);

insert into auth.users (id, email)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@test.dev'),
       ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@test.dev');
create temp table planner_ids as
select (select id from public.workspaces where owner_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') as workspace_id,
       (select id from public.workspaces where owner_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') as b_workspace_id;
grant select on planner_ids to authenticated;
create temp table planner_clock as select (now() at time zone 'Africa/Lagos')::date as today;
grant select on planner_clock to authenticated;

insert into public.tasks (workspace_id, title, due_date)
select p.workspace_id, 'Task ' || n, c.today from planner_ids p cross join planner_clock c cross join generate_series(1, 4) n;
create temp table planner_tasks as select id, row_number() over (order by title) as n from public.tasks where title like 'Task %';
grant select on planner_tasks to authenticated;
insert into public.tasks (workspace_id, title, due_date)
select p.b_workspace_id, 'B task', c.today from planner_ids p cross join planner_clock c;
create temp table b_task as select id from public.tasks where title = 'B task';
grant select on b_task to authenticated;
insert into public.tasks (workspace_id, title, due_date)
select p.workspace_id, 'Carry ' || n, c.today - 1 from planner_ids p cross join planner_clock c cross join generate_series(1, 4) n;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(public.set_today_top3((select id from planner_tasks where n = 1), (select today from planner_clock), true), 'ok', 'first task pins');
select is(public.set_today_top3((select id from planner_tasks where n = 2), (select today from planner_clock), true), 'ok', 'second task pins');
select is(public.set_today_top3((select id from planner_tasks where n = 3), (select today from planner_clock), true), 'ok', 'third task pins');
select is(public.set_today_top3((select id from planner_tasks where n = 4), (select today from planner_clock), true), 'limit', 'fourth task is refused');
select is(public.set_today_top3((select id from b_task), (select today from planner_clock), true), 'forbidden', 'A cannot pin B task');
select is((select count(*)::int from public.tasks where is_top3_for = (select today from planner_clock)), 3, 'no more than three tasks are pinned');
select is(public.roll_overdue_tasks((select workspace_id from planner_ids), (select today from planner_clock)), 4, 'overdue tasks roll forward once');
select throws_ok($$select public.roll_overdue_tasks((select b_workspace_id from planner_ids), (select today from planner_clock))$$,
  '42501', 'Workspace membership required', 'A cannot roll over B tasks');
select * from finish();
rollback;
