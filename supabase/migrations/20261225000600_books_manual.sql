-- M8: manually tracked books, sessions, private notes, and progress.

create table public.books (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 240),
  author text check (author is null or length(trim(author)) <= 180),
  isbn text check (isbn is null or length(trim(isbn)) <= 32),
  total_pages integer not null check (total_pages > 0),
  cover_url text check (cover_url is null or length(cover_url) <= 2048),
  status text not null default 'want' check (status in ('want','reading','finished','dropped')),
  life_area_id uuid not null,
  goal_id uuid,
  started_on date,
  finished_on date,
  rating integer check (rating is null or rating between 1 and 5),
  verdict text check (verdict is null or length(trim(verdict)) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id,id),
  foreign key (workspace_id,life_area_id) references public.life_areas(workspace_id,id) on delete restrict,
  foreign key (workspace_id,goal_id) references public.goals(workspace_id,id) on delete set null (goal_id),
  check ((status = 'finished') = (finished_on is not null)),
  check (status <> 'finished' or (rating is not null and length(trim(coalesce(verdict,''))) > 0))
);
create index books_workspace_status_idx on public.books(workspace_id,status,created_at desc);
create index books_workspace_area_idx on public.books(workspace_id,life_area_id,status);
create trigger books_updated_at before update on public.books
  for each row execute function public.set_updated_at();

create table public.reading_sessions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  book_id uuid not null,
  read_on date not null,
  page_from integer not null check (page_from >= 0),
  page_to integer not null check (page_to >= page_from),
  minutes integer check (minutes is null or minutes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id,id),
  foreign key (workspace_id,book_id) references public.books(workspace_id,id) on delete cascade
);
create index reading_sessions_book_date_idx on public.reading_sessions(workspace_id,book_id,read_on desc);
create index reading_sessions_workspace_date_idx on public.reading_sessions(workspace_id,read_on);
create trigger reading_sessions_updated_at before update on public.reading_sessions
  for each row execute function public.set_updated_at();

create table public.book_notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  book_id uuid not null,
  kind text not null check (kind in ('highlight','takeaway','action','ai_summary')),
  body text not null check (length(trim(body)) between 1 and 4000),
  page integer check (page is null or page > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id,id),
  foreign key (workspace_id,book_id) references public.books(workspace_id,id) on delete cascade
);
create index book_notes_book_created_idx on public.book_notes(workspace_id,book_id,created_at desc);
create trigger book_notes_updated_at before update on public.book_notes
  for each row execute function public.set_updated_at();

-- Keep page ranges and note page references inside the linked book.
create or replace function public.validate_reading_page_bounds()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_total_pages integer;
begin
  select b.total_pages into v_total_pages from public.books b
    where b.workspace_id=new.workspace_id and b.id=new.book_id;
  if v_total_pages is null then
    raise exception 'Book not found in this workspace' using errcode='23503';
  end if;
  if new.page_to > v_total_pages then
    raise exception 'Reading session cannot exceed the book page count' using errcode='23514';
  end if;
  return new;
end;
$$;
create trigger reading_sessions_page_bounds before insert or update on public.reading_sessions
  for each row execute function public.validate_reading_page_bounds();

create or replace function public.validate_book_note_page()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_total_pages integer;
begin
  if new.page is null then return new; end if;
  select b.total_pages into v_total_pages from public.books b
    where b.workspace_id=new.workspace_id and b.id=new.book_id;
  if v_total_pages is null then raise exception 'Book not found in this workspace' using errcode='23503'; end if;
  if new.page > v_total_pages then raise exception 'Note page cannot exceed the book page count' using errcode='23514'; end if;
  return new;
end;
$$;
create trigger book_notes_page_bounds before insert or update on public.book_notes
  for each row execute function public.validate_book_note_page();

create or replace function public.prevent_book_shrinking_below_sessions()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.total_pages < old.total_pages and exists (
    select 1 from public.reading_sessions rs where rs.workspace_id=old.workspace_id
      and rs.book_id=old.id and rs.page_to>new.total_pages
  ) then
    raise exception 'Book page count cannot be lower than a saved reading session' using errcode='23514';
  end if;
  if new.total_pages < old.total_pages and exists (
    select 1 from public.book_notes n where n.workspace_id=old.workspace_id
      and n.book_id=old.id and n.page>new.total_pages
  ) then
    raise exception 'Book page count cannot be lower than a saved note page' using errcode='23514';
  end if;
  return new;
end;
$$;
create trigger books_preserve_pages before update of total_pages on public.books
  for each row execute function public.prevent_book_shrinking_below_sessions();

-- Direct status edits would bypass finish requirements and linked count-goal updates.
create or replace function public.guard_book_status_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op='INSERT' and new.status='finished' then
    raise exception 'Use set_book_status to finish a book' using errcode='23514';
  end if;
  if tg_op='UPDATE' and new.status is distinct from old.status
    and current_setting('uplix.book_status_rpc',true) is distinct from 'on' then
    raise exception 'Use set_book_status to change book status' using errcode='23514';
  end if;
  return new;
end;
$$;
create trigger books_status_guard before insert or update of status on public.books
  for each row execute function public.guard_book_status_change();

create or replace function public.sync_finished_book_goal_count()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status='finished' and old.goal_id is distinct from new.goal_id then
    if old.goal_id is not null then
      update public.goals g set current_value=greatest(g.current_value-1,0)
        where g.workspace_id=old.workspace_id and g.id=old.goal_id and g.metric_type='count';
    end if;
    if new.goal_id is not null then
      update public.goals g set current_value=g.current_value+1
        where g.workspace_id=new.workspace_id and g.id=new.goal_id and g.metric_type='count';
    end if;
  end if;
  return new;
end;
$$;
create trigger books_sync_finished_goal after update of goal_id on public.books
  for each row execute function public.sync_finished_book_goal_count();

create or replace function public.set_book_status(
  p_book_id uuid,
  p_status text,
  p_rating integer default null,
  p_verdict text default null,
  p_takeaway text default null,
  p_finished_on date default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_book public.books%rowtype;
  v_today date;
  v_entering_finished boolean;
  v_leaving_finished boolean;
begin
  if p_status is null or p_status not in ('want','reading','finished','dropped') then
    raise exception 'Invalid book status' using errcode='22023';
  end if;
  select b.* into v_book from public.books b
    where b.id=p_book_id and public.is_workspace_member(b.workspace_id) for update;
  if not found then
    raise exception 'Workspace membership required' using errcode='42501';
  end if;
  select (now() at time zone w.timezone)::date into v_today
    from public.workspaces w where w.id=v_book.workspace_id;
  v_entering_finished := v_book.status<>'finished' and p_status='finished';
  v_leaving_finished := v_book.status='finished' and p_status<>'finished';

  if v_entering_finished then
    if p_rating is null or p_rating not between 1 and 5
      or length(trim(coalesce(p_verdict,'')))=0 or length(trim(p_verdict))>500
      or length(trim(coalesce(p_takeaway,'')))=0 or length(trim(p_takeaway))>4000 then
      raise exception 'Finishing a book requires a rating, verdict, and takeaway' using errcode='23514';
    end if;
    insert into public.book_notes(workspace_id,book_id,kind,body)
    values (v_book.workspace_id,v_book.id,'takeaway',trim(p_takeaway));
  end if;

  perform set_config('uplix.book_status_rpc','on',true);
  update public.books b set
    status=p_status,
    started_on=case when p_status in ('reading','finished') then coalesce(b.started_on,v_today) else b.started_on end,
    finished_on=case when p_status='finished' then coalesce(p_finished_on,
      case when v_book.status='finished' then v_book.finished_on else v_today end) else null end,
    rating=case when p_status='finished' then coalesce(p_rating,b.rating) else null end,
    verdict=case when p_status='finished' then coalesce(nullif(trim(p_verdict),''),b.verdict) else null end
  where b.workspace_id=v_book.workspace_id and b.id=v_book.id;
  perform set_config('uplix.book_status_rpc','off',true);

  if v_entering_finished and v_book.goal_id is not null then
    update public.goals g set current_value=g.current_value+1
      where g.workspace_id=v_book.workspace_id and g.id=v_book.goal_id and g.metric_type='count';
  elsif v_leaving_finished and v_book.goal_id is not null then
    update public.goals g set current_value=greatest(g.current_value-1,0)
      where g.workspace_id=v_book.workspace_id and g.id=v_book.goal_id and g.metric_type='count';
  end if;
  return v_book.id;
end;
$$;
revoke all on function public.set_book_status(uuid,text,integer,text,text,date) from public,anon;
grant execute on function public.set_book_status(uuid,text,integer,text,text,date) to authenticated;

create or replace function public.reverse_finished_book_goal_count()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status='finished' and old.goal_id is not null then
    update public.goals g set current_value=greatest(g.current_value-1,0)
      where g.workspace_id=old.workspace_id and g.id=old.goal_id and g.metric_type='count';
  end if;
  return old;
end;
$$;
create trigger books_reverse_goal_count_after_delete after delete on public.books
  for each row execute function public.reverse_finished_book_goal_count();

create or replace function public.weekly_book_reflections(p_week_start date)
returns table (
  workspace_id uuid,life_area_id uuid,takeaway text,private_takeaways_count integer
)
language sql stable security invoker set search_path = '' as $$
with viewer_workspaces as (
  select wm.workspace_id,w.timezone from public.workspace_members wm
  join public.workspaces w on w.id=wm.workspace_id where wm.user_id=(select auth.uid())
), ranked as (
  select b.workspace_id,b.life_area_id,la.is_private,n.body,n.created_at,
    row_number() over(partition by b.workspace_id,b.life_area_id order by n.created_at desc,n.id desc) rank
  from public.book_notes n join public.books b on b.workspace_id=n.workspace_id and b.id=n.book_id
  join public.life_areas la on la.workspace_id=b.workspace_id and la.id=b.life_area_id
  join viewer_workspaces vw on vw.workspace_id=b.workspace_id
  where n.kind='takeaway' and p_week_start is not null
    and (n.created_at at time zone vw.timezone)::date>=p_week_start
    and (n.created_at at time zone vw.timezone)::date<p_week_start+7
), private_counts as (
  select workspace_id,life_area_id,count(*)::integer total from ranked where is_private group by workspace_id,life_area_id
), public_latest as (
  select workspace_id,life_area_id,body from ranked where not is_private and rank=1
)
select la.workspace_id,la.id,case when la.is_private then null else pl.body end,
  case when la.is_private then coalesce(pc.total,0) else 0 end
from public.life_areas la join viewer_workspaces vw on vw.workspace_id=la.workspace_id
left join private_counts pc on pc.workspace_id=la.workspace_id and pc.life_area_id=la.id
left join public_latest pl on pl.workspace_id=la.workspace_id and pl.life_area_id=la.id
where p_week_start is not null;
$$;
revoke all on function public.weekly_book_reflections(date) from public,anon;
grant execute on function public.weekly_book_reflections(date) to authenticated;


alter table public.books enable row level security;
alter table public.reading_sessions enable row level security;
alter table public.book_notes enable row level security;
create policy books_select on public.books for select to authenticated using (public.is_workspace_member(workspace_id));
create policy books_insert on public.books for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy books_update on public.books for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy books_delete on public.books for delete to authenticated using (public.is_workspace_member(workspace_id));
create policy reading_sessions_select on public.reading_sessions for select to authenticated using (public.is_workspace_member(workspace_id));
create policy reading_sessions_insert on public.reading_sessions for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy reading_sessions_update on public.reading_sessions for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy reading_sessions_delete on public.reading_sessions for delete to authenticated using (public.is_workspace_member(workspace_id));
create policy book_notes_select on public.book_notes for select to authenticated using (public.is_workspace_member(workspace_id));
create policy book_notes_insert on public.book_notes for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy book_notes_update on public.book_notes for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy book_notes_delete on public.book_notes for delete to authenticated using (public.is_workspace_member(workspace_id));
grant select,insert,update,delete on public.books,public.reading_sessions,public.book_notes to authenticated;

create or replace view public.book_progress with (security_invoker=true) as
select b.workspace_id,b.id as book_id,b.title,b.author,b.total_pages,b.status,b.life_area_id,b.goal_id,
  b.started_on,b.finished_on,b.rating,b.verdict,
  coalesce((select max(rs.page_to) from public.reading_sessions rs
    where rs.workspace_id=b.workspace_id and rs.book_id=b.id),0)::integer as current_page,
  case when b.total_pages=0 then 0::numeric else round(100::numeric*coalesce((
    select max(rs.page_to) from public.reading_sessions rs where rs.workspace_id=b.workspace_id and rs.book_id=b.id
  ),0)/b.total_pages,1) end as percent,
  coalesce((select sum(rs.page_to-rs.page_from)::integer from public.reading_sessions rs
    join public.workspaces w on w.id=rs.workspace_id
    where rs.workspace_id=b.workspace_id and rs.book_id=b.id
      and rs.read_on >= (now() at time zone w.timezone)::date-6
      and rs.read_on <= (now() at time zone w.timezone)::date),0)::integer as pages_last_7_days,
  coalesce((select sum(rs.page_to-rs.page_from)::numeric/30 from public.reading_sessions rs
    join public.workspaces w on w.id=rs.workspace_id
    where rs.workspace_id=b.workspace_id and rs.book_id=b.id
      and rs.read_on >= (now() at time zone w.timezone)::date-29
      and rs.read_on <= (now() at time zone w.timezone)::date),0)::numeric as pages_per_day_30d
from public.books b;
grant select on public.book_progress to authenticated;

-- Include reading activity in the shared weekly area aggregates.
drop function public.save_weekly_review(date,text,text,text);
drop function public.weekly_stats(date);
create function public.weekly_stats(p_week_start date)
returns table (
  workspace_id uuid,life_area_id uuid,tasks_completed integer,tasks_open_overdue integer,
  habit_done integer,habit_target integer,goals_moved integer,goals_neglected integer,wins_count integer,
  people_contacted_in_rhythm integer,people_overdue integer,pages_read integer,books_finished integer
)
language sql stable security invoker set search_path = '' as $$
with viewer_workspaces as (
  select wm.workspace_id,w.timezone from public.workspace_members wm
  join public.workspaces w on w.id=wm.workspace_id where wm.user_id=(select auth.uid())
), completed as (
  select l.workspace_id,l.goal_id,t.id task_id from public.task_goal_links l
  join public.tasks t on t.workspace_id=l.workspace_id and t.id=l.task_id
  join viewer_workspaces vw on vw.workspace_id=t.workspace_id
  where t.status='completed' and (t.completed_at at time zone vw.timezone)::date>=p_week_start
    and (t.completed_at at time zone vw.timezone)::date<p_week_start+7
), task_area as (
  select distinct c.workspace_id,g.life_area_id,c.task_id from completed c
  join public.goals g on g.workspace_id=c.workspace_id and g.id=c.goal_id
), habit_counts as (
  select a.workspace_id,a.life_area_id,sum(a.done)::integer done from (
    select hs.workspace_id,hs.life_area_id,sum(hs.habits_done)::integer done
    from public.habit_stats_public hs join viewer_workspaces vw on vw.workspace_id=hs.workspace_id
    where hs.log_date>=p_week_start and hs.log_date<p_week_start+7 group by hs.workspace_id,hs.life_area_id
    union all
    select h.workspace_id,h.life_area_id,count(*) filter(where l.done)::integer done
    from public.habits h join public.life_areas la on la.workspace_id=h.workspace_id and la.id=h.life_area_id
    join public.habit_logs l on l.workspace_id=h.workspace_id and l.habit_id=h.id
      and l.log_date>=p_week_start and l.log_date<p_week_start+7
    join viewer_workspaces vw on vw.workspace_id=h.workspace_id
    where h.active and (h.is_private or la.is_private) group by h.workspace_id,h.life_area_id
  ) a group by a.workspace_id,a.life_area_id
), area_habit_target as (
  select h.workspace_id,h.life_area_id,
    sum(case h.schedule_type when 'daily' then 7 when 'weekdays' then cardinality(h.weekdays) else h.target_per_week end)::integer target
  from public.habits h join public.life_areas la on la.workspace_id=h.workspace_id and la.id=h.life_area_id
  join viewer_workspaces vw on vw.workspace_id=h.workspace_id where h.active group by h.workspace_id,h.life_area_id
), goal_counts as (
  select g.workspace_id,g.life_area_id,
    count(*) filter(where (ga.last_activity_at at time zone vw.timezone)::date>=p_week_start
      and (ga.last_activity_at at time zone vw.timezone)::date<p_week_start+7)::integer moved,
    count(*) filter(where ga.neglected)::integer neglected
  from public.goals g join public.goal_activity ga on ga.workspace_id=g.workspace_id and ga.goal_id=g.id
  join viewer_workspaces vw on vw.workspace_id=g.workspace_id where g.status='active' group by g.workspace_id,g.life_area_id
), open_tasks as (
  select distinct t.workspace_id,g.life_area_id,t.id task_id from public.tasks t
  join public.task_goal_links l on l.workspace_id=t.workspace_id and l.task_id=t.id
  join public.goals g on g.workspace_id=l.workspace_id and g.id=l.goal_id
  where t.status='open' and t.due_date<p_week_start+7
), wins as (
  select wi.workspace_id,wi.life_area_id,count(*)::integer total from public.wins wi
  join viewer_workspaces vw on vw.workspace_id=wi.workspace_id
  where wi.achieved_on>=p_week_start and wi.achieved_on<p_week_start+7
  group by wi.workspace_id,wi.life_area_id
), contact_events as (
  select p.workspace_id,p.id person_id,p.contact_rhythm_days,i.occurred_at,
    lag(i.occurred_at) over(partition by p.workspace_id,p.id order by i.occurred_at) previous_contact
  from public.people p join public.interactions i on i.workspace_id=p.workspace_id and i.person_id=p.id
  join viewer_workspaces vw on vw.workspace_id=p.workspace_id
  join public.life_areas la on la.workspace_id=p.workspace_id and la.key='social'
  where p.archived_at is null and p.contact_rhythm_days is not null
), people_stats as (
  select la.workspace_id,la.id life_area_id,
    (select count(distinct ce.person_id)::integer from contact_events ce
      where ce.workspace_id=la.workspace_id
        and (ce.occurred_at at time zone vw.timezone)::date>=p_week_start
        and (ce.occurred_at at time zone vw.timezone)::date<p_week_start+7
        and (ce.previous_contact is null or ce.occurred_at<=ce.previous_contact+ce.contact_rhythm_days*interval '1 day')) contacted,
    (select count(*)::integer from public.people p
      where p.workspace_id=la.workspace_id and p.archived_at is null
        and (p.snoozed_until is null or p.snoozed_until<p_week_start+7)
        and ((p.next_followup_at is not null and p.next_followup_at<p_week_start+7)
          or (p.contact_rhythm_days is not null and p.last_contact_at is not null
            and (p.last_contact_at at time zone vw.timezone)::date+p.contact_rhythm_days<p_week_start+7))) overdue
  from public.life_areas la join viewer_workspaces vw on vw.workspace_id=la.workspace_id
  where la.key='social'
), book_counts as (
  select b.workspace_id,b.life_area_id,
    coalesce(sum(rs.page_to-rs.page_from) filter(where rs.read_on>=p_week_start and rs.read_on<p_week_start+7),0)::integer pages_read,
    count(distinct b.id) filter(where b.status='finished' and b.finished_on>=p_week_start and b.finished_on<p_week_start+7)::integer books_finished
  from public.books b join viewer_workspaces vw on vw.workspace_id=b.workspace_id
  left join public.reading_sessions rs on rs.workspace_id=b.workspace_id and rs.book_id=b.id
  group by b.workspace_id,b.life_area_id
)
select la.workspace_id,la.id,
  (select count(distinct ta.task_id)::integer from task_area ta where ta.workspace_id=la.workspace_id and ta.life_area_id=la.id),
  (select count(distinct ot.task_id)::integer from open_tasks ot where ot.workspace_id=la.workspace_id and ot.life_area_id=la.id),
  coalesce(hc.done,0),coalesce(ht.target,0),coalesce(gc.moved,0),coalesce(gc.neglected,0),coalesce(w.total,0),
  coalesce(ps.contacted,0),coalesce(ps.overdue,0),
  coalesce(bc.pages_read,0),coalesce(bc.books_finished,0)
from public.life_areas la join viewer_workspaces vw on vw.workspace_id=la.workspace_id
left join habit_counts hc on hc.workspace_id=la.workspace_id and hc.life_area_id=la.id
left join area_habit_target ht on ht.workspace_id=la.workspace_id and ht.life_area_id=la.id
left join goal_counts gc on gc.workspace_id=la.workspace_id and gc.life_area_id=la.id
left join wins w on w.workspace_id=la.workspace_id and w.life_area_id=la.id
left join people_stats ps on ps.workspace_id=la.workspace_id and ps.life_area_id=la.id
left join book_counts bc on bc.workspace_id=la.workspace_id and bc.life_area_id=la.id
where p_week_start is not null and extract(isodow from p_week_start)=1;
$$;
revoke all on function public.weekly_stats(date) from public,anon;
grant execute on function public.weekly_stats(date) to authenticated;

create or replace function public.save_weekly_review(
  p_week_start date,p_went_well text,p_avoided text,p_change_next text
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_workspace_id uuid;
  v_timezone text;
  v_today date;
  v_review_id uuid;
  v_snapshot jsonb;
begin
  select wm.workspace_id,w.timezone into v_workspace_id,v_timezone
  from public.workspace_members wm join public.workspaces w on w.id=wm.workspace_id
  where wm.user_id=(select auth.uid()) order by wm.created_at limit 1;
  if v_workspace_id is null then raise exception 'Workspace membership required' using errcode='42501'; end if;
  if p_week_start is null or extract(isodow from p_week_start)<>1 then
    raise exception 'Review week must start on Monday' using errcode='22023';
  end if;
  v_today := (now() at time zone v_timezone)::date;
  if p_week_start>v_today or v_today>=p_week_start+14 then
    raise exception 'Review week is outside its editable period' using errcode='55000';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_workspace_id::text),hashtext(p_week_start::text));
  select jsonb_agg(jsonb_build_object(
    'life_area_id',s.life_area_id,'tasks_completed',s.tasks_completed,'tasks_open_overdue',s.tasks_open_overdue,
    'habit_done',s.habit_done,'habit_target',s.habit_target,'goals_moved',s.goals_moved,
    'goals_neglected',s.goals_neglected,'wins_count',s.wins_count,
    'people_contacted_in_rhythm',s.people_contacted_in_rhythm,'people_overdue',s.people_overdue,
    'pages_read',s.pages_read,'books_finished',s.books_finished
  ) order by s.life_area_id) into v_snapshot
  from public.weekly_stats(p_week_start) s where s.workspace_id=v_workspace_id;
  insert into public.weekly_reviews(workspace_id,week_start,stats_snapshot,went_well,avoided,change_next)
  values (v_workspace_id,p_week_start,coalesce(v_snapshot,'[]'::jsonb),coalesce(p_went_well,''),coalesce(p_avoided,''),coalesce(p_change_next,''))
  on conflict (workspace_id,week_start) do update set
    went_well=excluded.went_well,avoided=excluded.avoided,change_next=excluded.change_next,updated_at=now()
  returning id into v_review_id;
  return v_review_id;
end;
$$;
revoke all on function public.save_weekly_review(date,text,text,text) from public,anon;
grant execute on function public.save_weekly_review(date,text,text,text) to authenticated;

create or replace function public.validate_weekly_review_write()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_workspace_id uuid;
  v_week_start date;
  v_timezone text;
  v_today date;
  v_entry jsonb;
  v_count_key text;
begin
  if tg_op='DELETE' then v_workspace_id:=old.workspace_id; v_week_start:=old.week_start;
  else v_workspace_id:=new.workspace_id; v_week_start:=new.week_start; end if;
  select w.timezone into v_timezone from public.workspaces w where w.id=v_workspace_id;
  v_today:=(now() at time zone v_timezone)::date;
  if v_today>=v_week_start+14 then raise exception 'Weekly review is locked' using errcode='55000'; end if;
  if tg_op='DELETE' then return old; end if;
  if v_week_start>v_today then raise exception 'Review week cannot be in the future' using errcode='22023'; end if;
  if tg_op='UPDATE' and new.stats_snapshot is distinct from old.stats_snapshot then
    raise exception 'Review stats snapshot is frozen' using errcode='55000';
  end if;
  if jsonb_typeof(new.stats_snapshot)<>'array' then
    raise exception 'Review snapshot must contain counts only' using errcode='23514';
  end if;
  for v_entry in select value from jsonb_array_elements(new.stats_snapshot) loop
    if jsonb_typeof(v_entry)<>'object'
      or v_entry-array['life_area_id','tasks_completed','tasks_open_overdue','habit_done','habit_target',
        'goals_moved','goals_neglected','wins_count','people_contacted_in_rhythm','people_overdue','pages_read','books_finished']<>'{}'::jsonb
      or not (v_entry ?& array['life_area_id','tasks_completed','tasks_open_overdue','habit_done','habit_target',
        'goals_moved','goals_neglected','wins_count'])
      or (v_entry ? 'people_contacted_in_rhythm')<>(v_entry ? 'people_overdue')
      or (v_entry ? 'pages_read')<>(v_entry ? 'books_finished')
      or (tg_op='INSERT' and not (v_entry ?& array['people_contacted_in_rhythm','people_overdue','pages_read','books_finished']))
      or jsonb_typeof(v_entry->'life_area_id')<>'string' then
      raise exception 'Review snapshot must contain counts only' using errcode='23514';
    end if;
    foreach v_count_key in array array['tasks_completed','tasks_open_overdue','habit_done','habit_target','goals_moved',
      'goals_neglected','wins_count','people_contacted_in_rhythm','people_overdue','pages_read','books_finished'] loop
      if v_entry ? v_count_key and (jsonb_typeof(v_entry->v_count_key)<>'number'
        or (v_entry->>v_count_key)::numeric<0 or (v_entry->>v_count_key)::numeric<>trunc((v_entry->>v_count_key)::numeric)) then
        raise exception 'Review snapshot must contain counts only' using errcode='23514';
      end if;
    end loop;
    perform (v_entry->>'life_area_id')::uuid;
  end loop;
  return new;
end;
$$;
