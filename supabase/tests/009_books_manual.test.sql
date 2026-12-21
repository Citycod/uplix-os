-- pgTAP: M8 manual book tracking, progress, privacy, and goal counts.
begin;
select plan(31);

insert into auth.users (id,email) values
 ('11111111-1111-4111-8111-111111111111','books-a@test.dev'),
 ('22222222-2222-4222-8222-222222222222','books-b@test.dev');
create temp table books_test_ids as
select (select id from public.workspaces where owner_id='11111111-1111-4111-8111-111111111111') a_workspace,
       (select id from public.workspaces where owner_id='22222222-2222-4222-8222-222222222222') b_workspace,
       (select la.id from public.life_areas la join public.workspaces w on w.id=la.workspace_id
         where w.owner_id='11111111-1111-4111-8111-111111111111' and la.key='career') career_area,
       (select la.id from public.life_areas la join public.workspaces w on w.id=la.workspace_id
         where w.owner_id='11111111-1111-4111-8111-111111111111' and la.key='spiritual') private_area;
grant select on books_test_ids to authenticated;

insert into public.goals(workspace_id,life_area_id,title,period_type,start_date,due_date,metric_type,current_value)
select a_workspace,career_area,'Books completed','year',date '2026-01-01',date '2026-12-31','count',4 from books_test_ids;
create temp table book_goal_id as select id from public.goals where title='Books completed';
insert into public.books(workspace_id,title,author,total_pages,life_area_id,goal_id)
select a_workspace,'A real book','Author',100,career_area,(select id from book_goal_id) from books_test_ids;
create temp table tracked_book as select id from public.books where title='A real book';
insert into public.books(workspace_id,title,total_pages,life_area_id)
select a_workspace,'Private shelf book',80,private_area from books_test_ids;
create temp table private_book as select id from public.books where title='Private shelf book';
insert into public.books(workspace_id,title,total_pages,life_area_id)
select b_workspace,'B shelf book',20,la.id from books_test_ids t
join public.life_areas la on la.workspace_id=t.b_workspace and la.key='career';
create temp table b_book as select b.id from public.books b where b.title='B shelf book';
grant select on book_goal_id,tracked_book,private_book,b_book to authenticated;
insert into public.reading_sessions(workspace_id,book_id,read_on,page_from,page_to)
select b_workspace,(select id from b_book),date '2026-12-18',0,5 from books_test_ids;
insert into public.book_notes(workspace_id,book_id,kind,body)
select b_workspace,(select id from b_book),'takeaway','B private note' from books_test_ids;
insert into public.book_notes(workspace_id,book_id,kind,body,created_at)
select a_workspace,(select id from tracked_book),'takeaway','Weekly takeaway',timestamptz '2026-12-18 12:00:00+00' from books_test_ids;
insert into public.book_notes(workspace_id,book_id,kind,body,created_at)
select a_workspace,(select id from private_book),'takeaway','Private secret',timestamptz '2026-12-18 12:00:00+00' from books_test_ids;

select ok((select relrowsecurity from pg_class where oid='public.books'::regclass),'books has RLS enabled');
select ok((select relrowsecurity from pg_class where oid='public.reading_sessions'::regclass),'reading sessions have RLS enabled');
select ok((select relrowsecurity from pg_class where oid='public.book_notes'::regclass),'book notes have RLS enabled');
select throws_ok($$insert into public.reading_sessions(workspace_id,book_id,read_on,page_from,page_to)
  select b_workspace,(select id from tracked_book),date '2026-12-15',0,10 from books_test_ids$$,
  '23503',null,'composite book foreign key rejects cross-workspace sessions');
select throws_ok($$insert into public.reading_sessions(workspace_id,book_id,read_on,page_from,page_to)
  select a_workspace,(select id from tracked_book),date '2026-12-15',0,101 from books_test_ids$$,
  '23514',null,'session trigger rejects pages beyond total pages');
select throws_ok($$insert into public.book_notes(workspace_id,book_id,kind,body,page)
  select a_workspace,(select id from tracked_book),'highlight','Too far',101 from books_test_ids$$,
  '23514',null,'note page trigger rejects pages beyond total pages');
select throws_ok($$update public.books set total_pages=5 where id=(select id from tracked_book)$$,
  '23514',null,'page count cannot shrink below a saved session');

insert into public.reading_sessions(workspace_id,book_id,read_on,page_from,page_to)
select a_workspace,(select id from tracked_book),d,pg-10,pg from books_test_ids
cross join (values (date '2026-12-15',20),(date '2026-12-17',30),(date '2026-12-20',40)) as s(d,pg);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
select is((select current_page from public.book_progress where book_id=(select id from tracked_book)),40,'current page uses the highest logged page');
select is((select percent from public.book_progress where book_id=(select id from tracked_book)),40.0::numeric,'progress percent is correct');
select is((select pages_last_7_days from public.book_progress where book_id=(select id from tracked_book)),30,'last seven days sum the logged pages');
select is((select pages_per_day_30d from public.book_progress where book_id=(select id from tracked_book)),1.0::numeric,'30 day pace divides logged pages by 30');
select throws_ok($$select public.set_book_status((select id from tracked_book),'finished',5,'Good read',null,date '2026-12-20')$$,
  '23514',null,'finishing requires a takeaway');
select throws_ok($$update public.books set status='finished',finished_on=date '2026-12-20',rating=5,verdict='Bypass'
  where id=(select id from tracked_book)$$,'23514',null,'direct status edits are rejected');
select public.set_book_status((select id from tracked_book),'finished',5,'Useful and clear','Keep showing up',date '2026-12-20');
select is((select current_value from public.goals where id=(select id from book_goal_id)),5::bigint,'finish increments a count goal once');
select public.set_book_status((select id from tracked_book),'finished');
select is((select current_value from public.goals where id=(select id from book_goal_id)),5::bigint,'repeating finished status does not increment twice');
select is((select count(*)::integer from public.book_notes where book_id=(select id from tracked_book) and kind='takeaway'),2,
  'repeating finished status does not duplicate the takeaway');
select public.set_book_status((select id from tracked_book),'reading');
select is((select current_value from public.goals where id=(select id from book_goal_id)),4::bigint,'leaving finished reverses the goal count');
select public.set_book_status((select id from tracked_book),'reading');
select is((select current_value from public.goals where id=(select id from book_goal_id)),4::bigint,'repeating unfinished status does not decrement twice');
select public.set_book_status((select id from tracked_book),'finished',4,'Worth rereading','Second pass takeaway',date '2026-12-20');
select is((select current_value from public.goals where id=(select id from book_goal_id)),5::bigint,'finishing again increments the count once');

select is((select pages_read from public.weekly_stats(date '2026-12-14') where life_area_id=(select career_area from books_test_ids)),30,
  'weekly stats count pages read by book area');
select is((select books_finished from public.weekly_stats(date '2026-12-14') where life_area_id=(select career_area from books_test_ids)),1,
  'weekly stats count books finished in the week');
select is((select takeaway from public.weekly_book_reflections(date '2026-12-14') where life_area_id=(select career_area from books_test_ids)),
  'Weekly takeaway','public area reflection returns its latest weekly takeaway');
select is((select takeaway from public.weekly_book_reflections(date '2026-12-14') where life_area_id=(select private_area from books_test_ids)),
  null::text,'private area reflection never returns note text');
select is((select private_takeaways_count from public.weekly_book_reflections(date '2026-12-14') where life_area_id=(select private_area from books_test_ids)),
  1,'private area reflection returns only a takeaway count');
select public.save_weekly_review(date '2026-12-14','','','');
select is((select (entry.value->>'pages_read')::integer from public.weekly_reviews r
  cross join lateral jsonb_array_elements(r.stats_snapshot) entry
  where r.week_start=date '2026-12-14' and entry.value->>'life_area_id'=(select career_area::text from books_test_ids)),
  30,'weekly review snapshot stores pages read as a count');
select is((select (entry.value->>'books_finished')::integer from public.weekly_reviews r
  cross join lateral jsonb_array_elements(r.stats_snapshot) entry
  where r.week_start=date '2026-12-14' and entry.value->>'life_area_id'=(select career_area::text from books_test_ids)),
  1,'weekly review snapshot stores books finished as a count');
select ok(not exists(select 1 from public.weekly_reviews where week_start=date '2026-12-14'
  and stats_snapshot::text like '%Weekly takeaway%'),'weekly review snapshot excludes book note text');

select is((select count(*)::integer from public.books),2,'member sees books in their own workspace');
select is((select count(*)::integer from public.reading_sessions),3,'member cannot read another workspace reading sessions');
select is((select count(*)::integer from public.book_notes),4,'member cannot read another workspace book notes');
select throws_ok($$insert into public.books(workspace_id,title,total_pages,life_area_id)
  select b_workspace,'Intrusion',10,career_area from books_test_ids$$,'42501',null,'member cannot add a book to another workspace');
select * from finish();
rollback;
