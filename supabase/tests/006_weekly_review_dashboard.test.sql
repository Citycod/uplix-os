-- pgTAP: count-only review snapshots, aggregation, balance, caps, and workspace isolation.
begin;
select plan(26);

insert into auth.users (id,email) values
 ('cccccccc-cccc-cccc-cccc-cccccccccccc','review-a@test.dev'),
 ('dddddddd-dddd-dddd-dddd-dddddddddddd','review-b@test.dev');
create temp table review_test_ids as
select (select id from public.workspaces where owner_id='cccccccc-cccc-cccc-cccc-cccccccccccc') a_workspace,
       (select id from public.workspaces where owner_id='dddddddd-dddd-dddd-dddd-dddddddddddd') b_workspace,
       (select la.id from public.life_areas la join public.workspaces w on w.id=la.workspace_id where w.owner_id='cccccccc-cccc-cccc-cccc-cccccccccccc' and la.key='career') career_area,
       (select la.id from public.life_areas la join public.workspaces w on w.id=la.workspace_id where w.owner_id='cccccccc-cccc-cccc-cccc-cccccccccccc' and la.key='spiritual') spiritual_area,
       (select la.id from public.life_areas la join public.workspaces w on w.id=la.workspace_id where w.owner_id='dddddddd-dddd-dddd-dddd-dddddddddddd' and la.key='career') b_area;
grant select on review_test_ids to authenticated;

insert into public.goals(workspace_id,life_area_id,title,period_type,start_date,due_date,updated_at)
select a_workspace,career_area,'Career review goal','week',date '2026-12-07',date '2026-12-13',timestamptz '2026-12-08 12:00:00+00' from review_test_ids;
insert into public.goals(workspace_id,life_area_id,title,period_type,start_date,due_date,updated_at)
select a_workspace,spiritual_area,'Private area goal','week',date '2026-12-07',date '2026-12-13',timestamptz '2026-12-08 12:00:00+00' from review_test_ids;
insert into public.tasks(workspace_id,title,status,completed_at,due_date,created_at,updated_at)
select a_workspace,'Shipped a feature','completed',timestamptz '2026-12-08 12:00:00+00',date '2026-12-08',timestamptz '2026-12-08 12:00:00+00',timestamptz '2026-12-08 12:00:00+00' from review_test_ids;
insert into public.tasks(workspace_id,title,status,due_date,created_at,updated_at)
select a_workspace,'Overdue action','open',date '2026-12-10',timestamptz '2026-12-08 12:00:00+00',timestamptz '2026-12-08 12:00:00+00' from review_test_ids;
insert into public.task_goal_links(workspace_id,task_id,goal_id)
select t.workspace_id,t.id,g.id from public.tasks t join public.goals g on g.workspace_id=t.workspace_id
where t.title='Shipped a feature' and g.title='Career review goal';
insert into public.task_goal_links(workspace_id,task_id,goal_id)
select t.workspace_id,t.id,g.id from public.tasks t join public.goals g on g.workspace_id=t.workspace_id
where t.title='Overdue action' and g.title='Career review goal';
insert into public.habits(workspace_id,life_area_id,name,schedule_type)
select a_workspace,career_area,'Focused practice','daily' from review_test_ids;
insert into public.habits(workspace_id,life_area_id,name,schedule_type)
select a_workspace,spiritual_area,'Private devotion secret','daily' from review_test_ids;
insert into public.habit_logs(workspace_id,habit_id,log_date,done)
select h.workspace_id,h.id,date '2026-12-08',true from public.habits h where h.name in ('Focused practice','Private devotion secret');
insert into public.wins(workspace_id,life_area_id,title,achieved_on)
select a_workspace,career_area,'One meaningful win',date '2026-12-09' from review_test_ids;

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}',true);
select set_config('m5.review_id',public.save_weekly_review(date '2026-12-07','Good','Avoided','Adjust')::text,true);
select set_config('m5.snapshot',(select stats_snapshot::text from public.weekly_reviews where id=current_setting('m5.review_id')::uuid),true);
select set_config('request.jwt.claims','{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}',true);
select set_config('m5.b_review_id',public.save_weekly_review(date '2026-12-07','','','')::text,true);
insert into public.weekly_review_priorities(workspace_id,review_id,life_area_id,title,sort_order)
select b_workspace,current_setting('m5.b_review_id')::uuid,b_area,'B priority',1 from review_test_ids;
select set_config('request.jwt.claims','{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}',true);
select is(jsonb_array_length(public.dashboard_overview(date '2026-12-14')->'areas'),4,'dashboard overview returns the workspace life areas');
select is(jsonb_array_length(public.dashboard_overview()->'areas'),4,'dashboard overview derives the local workspace week');
select is((select tasks_completed from public.weekly_stats(date '2026-12-07') where life_area_id=(select career_area from review_test_ids)),1,'weekly task completion count is correct');
select is((select tasks_open_overdue from public.weekly_stats(date '2026-12-07') where life_area_id=(select career_area from review_test_ids)),1,'weekly overdue count is correct');
select is((select habit_done from public.weekly_stats(date '2026-12-07') where life_area_id=(select career_area from review_test_ids)),1,'weekly habit count is correct');
select is((select habit_target from public.weekly_stats(date '2026-12-07') where life_area_id=(select career_area from review_test_ids)),7,'daily habit target is seven');
select is((select goals_moved from public.weekly_stats(date '2026-12-07') where life_area_id=(select career_area from review_test_ids)),1,'goal activity in the week is counted');
select is((select goals_neglected from public.weekly_stats(date '2026-12-07') where life_area_id=(select career_area from review_test_ids)),0,'recent goal activity is not neglected');
select is((select wins_count from public.weekly_stats(date '2026-12-07') where life_area_id=(select career_area from review_test_ids)),1,'weekly win count is correct');
select is((select count(*)::integer from public.weekly_stats(date '2026-12-07')),4,'stats return one row per member life area');
select is((select round(sum(balance_percent),6) from public.balance_scores(date '2026-12-07')),100::numeric,'balance shares sum to 100');
select ok(position('Private devotion secret' in (select stats_snapshot::text from public.weekly_reviews where id=current_setting('m5.review_id')::uuid))=0,'private habit name is absent from snapshot');
insert into public.habit_logs(workspace_id,habit_id,log_date,done)
select h.workspace_id,h.id,date '2026-12-09',true from public.habits h where h.name='Focused practice';
select is(public.save_weekly_review(date '2026-12-07','Updated','Avoided','Adjust')::text,current_setting('m5.review_id'),'saving again updates the same review');
select is((select stats_snapshot::text from public.weekly_reviews where id=current_setting('m5.review_id')::uuid),current_setting('m5.snapshot'),'snapshot remains frozen after source counts change');
select is((select count(*)::integer from public.weekly_reviews where week_start=date '2026-12-07'),1,'saving twice does not duplicate a review');
insert into public.weekly_review_priorities(workspace_id,review_id,life_area_id,title,sort_order)
select (select a_workspace from review_test_ids),current_setting('m5.review_id')::uuid,(select career_area from review_test_ids),'Priority one',1;
insert into public.weekly_review_priorities(workspace_id,review_id,life_area_id,title,sort_order)
select (select a_workspace from review_test_ids),current_setting('m5.review_id')::uuid,(select career_area from review_test_ids),'Priority two',2;
insert into public.weekly_review_priorities(workspace_id,review_id,life_area_id,title,sort_order)
select (select a_workspace from review_test_ids),current_setting('m5.review_id')::uuid,(select career_area from review_test_ids),'Priority three',3;
select throws_ok($$insert into public.weekly_review_priorities(workspace_id,review_id,life_area_id,title,sort_order)
select (select a_workspace from review_test_ids),current_setting('m5.review_id')::uuid,(select career_area from review_test_ids),'Priority four',1$$,
  '23514','A life area can have at most three priorities','fourth priority for an area is rejected');
select is((select count(*)::integer from public.weekly_review_priorities where review_id=current_setting('m5.review_id')::uuid and life_area_id=(select career_area from review_test_ids)),3,'three priorities are retained for an area');
select is(public.create_weekly_priority_tasks(current_setting('m5.review_id')::uuid),3,'review priorities create next-week tasks');
select is(public.create_weekly_priority_tasks(current_setting('m5.review_id')::uuid),0,'saving priorities twice does not create duplicate tasks');
select is((select count(*)::integer from public.weekly_review_priorities where review_id=current_setting('m5.review_id')::uuid and task_id is not null),3,'each priority retains its created task id');
select throws_ok($$insert into public.weekly_review_priorities(workspace_id,review_id,life_area_id,title)
select b_workspace,current_setting('m5.b_review_id')::uuid,b_area,'Cross workspace' from review_test_ids$$,
  '23503','Review not found','cross-workspace priority insert is rejected');
select throws_ok($$insert into public.weekly_reviews(workspace_id,week_start,stats_snapshot)
select b_workspace,date '2026-12-07','[]'::jsonb from review_test_ids$$,
  '42501',null,'review RLS rejects another workspace');
select is((select count(*)::integer from public.weekly_reviews),1,'review RLS shows only current workspace');
select is((select count(*)::integer from public.weekly_review_priorities),3,'priority RLS shows only current workspace');
select results_eq($$update public.weekly_review_priorities set title='Changed by A' where title='B priority' returning 1$$,$$select 1 where false$$,'A cannot update B priorities');
select throws_ok($$select public.save_weekly_review(date '2026-11-30','','','')$$,
  '55000','Review week is outside its editable period','review cannot be saved after the following week');

select * from finish();
rollback;
