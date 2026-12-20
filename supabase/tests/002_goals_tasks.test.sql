-- pgTAP: M2 workspace isolation, goal progress and neglect activity.
begin;
select plan(16);

insert into auth.users (id, email)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@test.dev'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@test.dev');

create temp table m2_ids as
select
  (select id from public.workspaces where owner_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') as a_workspace,
  (select id from public.workspaces where owner_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') as b_workspace,
  (select la.id from public.life_areas la join public.workspaces w on w.id = la.workspace_id
   where w.owner_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and la.key = 'career') as a_area,
  (select la.id from public.life_areas la join public.workspaces w on w.id = la.workspace_id
   where w.owner_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and la.key = 'career') as b_area;
grant select on m2_ids to authenticated;

insert into public.goals (workspace_id, life_area_id, title, period_type, start_date, due_date, target_value, metric_type)
select a_workspace, a_area, 'A parent goal', 'year', date '2026-01-01', date '2026-12-31', 10, 'tasks' from m2_ids;
insert into public.goals (workspace_id, life_area_id, title, period_type, start_date, due_date, updated_at)
select b_workspace, b_area, 'B private goal', 'year', date '2026-01-01', date '2026-12-31', now() - interval '20 days' from m2_ids;
insert into public.goal_milestones (workspace_id, goal_id, title)
select g.workspace_id, g.id, 'B milestone' from public.goals g where g.title = 'B private goal';
create temp table goal_ids as
select (select id from public.goals where title = 'A parent goal') as a_goal,
       (select id from public.goals where title = 'B private goal') as b_goal;
grant select on goal_ids to authenticated;

insert into public.tasks (workspace_id, title, status, completed_at)
select a_workspace, 'Shared task', 'completed', now() from m2_ids;
create temp table task_ids as select id as a_task from public.tasks where title = 'Shared task';
grant select on task_ids to authenticated;
insert into public.task_goal_links (workspace_id, task_id, goal_id)
select m.a_workspace, t.a_task, g.a_goal from m2_ids m cross join task_ids t cross join goal_ids g;

-- A single task may support two goals in the same workspace.
insert into public.goals (workspace_id, life_area_id, title, period_type, start_date, due_date)
select a_workspace, a_area, 'Second goal', 'quarter', date '2026-01-01', date '2026-03-31' from m2_ids;
insert into public.task_goal_links (workspace_id, task_id, goal_id)
select m.a_workspace, t.a_task, g.id from m2_ids m cross join task_ids t
join public.goals g on g.workspace_id = m.a_workspace and g.title = 'Second goal';

insert into public.goals (workspace_id, life_area_id, title, period_type, start_date, due_date)
select a_workspace, a_area, 'Hierarchy root', 'year', date '2026-01-01', date '2026-12-31' from m2_ids;
insert into public.goals (workspace_id, life_area_id, parent_goal_id, title, period_type, start_date, due_date)
select g.workspace_id, g.life_area_id, g.id, 'Quarter child', 'quarter', date '2026-01-01', date '2026-03-31'
from public.goals g where g.title = 'Hierarchy root';
insert into public.goals (workspace_id, life_area_id, parent_goal_id, title, period_type, start_date, due_date)
select g.workspace_id, g.life_area_id, g.id, 'Week child', 'week', date '2026-01-05', date '2026-01-11'
from public.goals g where g.title = 'Quarter child';
insert into public.task_goal_links (workspace_id, task_id, goal_id)
select m.a_workspace, t.a_task, g.id from m2_ids m cross join task_ids t
join public.goals g on g.workspace_id = m.a_workspace and g.title = 'Week child';

select is((select count(*)::int from public.task_goal_links where task_id = (select a_task from task_ids)), 3,
  'one task can support multiple goals');
select is((select progress_percent::int from public.goal_progress where goal_id = (select a_goal from goal_ids)), 100,
  'completed linked task updates goal progress');
select ok((select neglected from public.goal_activity where goal_id = (select b_goal from goal_ids)),
  'goal with activity older than 14 days is neglected');
select ok(not (select neglected from public.goal_activity where goal_id = (select a_goal from goal_ids)),
  'recent task activity prevents neglect');
select is((select progress_percent::int from public.goal_progress p join public.goals g on g.id = p.goal_id
  where g.title = 'Hierarchy root'), 100, 'task completion rolls up across nested goal levels');
select ok(not (select a.neglected from public.goal_activity a join public.goals g on g.id = a.goal_id
  where g.title = 'Hierarchy root'), 'nested task activity rolls up to ancestor goal');
select throws_ok(
  $$update public.goals set parent_goal_id = (select id from public.goals where title = 'Week child')
      where title = 'Hierarchy root'$$,
  '23514', 'Goal hierarchy cannot contain a cycle', 'goal hierarchy cannot form a cycle');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select count(*)::int from public.goals), 5, 'A reads only A goals');
select is((select count(*)::int from public.goal_milestones), 0, 'A reads no B milestones');
select is((select count(*)::int from public.tasks), 1, 'A reads only A tasks');
select is((select count(*)::int from public.task_goal_links), 3, 'A reads only A task links');
select throws_ok(
  $$insert into public.tasks (workspace_id, title)
    select b_workspace, 'intrusion' from m2_ids$$,
  '42501', null, 'A cannot create a task in B workspace');
select throws_ok(
  $$insert into public.goal_milestones (workspace_id, goal_id, title)
    select m.b_workspace, g.a_goal, 'cross workspace' from m2_ids m cross join goal_ids g$$,
  '42501', null, 'RLS blocks inserting a milestone into another workspace');
select throws_ok(
  $$insert into public.task_goal_links (workspace_id, task_id, goal_id)
    select m.b_workspace, t.a_task, g.b_goal from m2_ids m cross join task_ids t cross join goal_ids g$$,
  '42501', null, 'RLS blocks inserting a task link into another workspace');

reset role;
set local role anon;
select is((select count(*)::int from public.goals), 0, 'anonymous user reads no goals');
select is((select count(*)::int from public.tasks), 0, 'anonymous user reads no tasks');

select * from finish();
rollback;
