-- M5: count-only weekly review snapshots and per-area priorities.
create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  week_start date not null,
  stats_snapshot jsonb not null default '[]'::jsonb check (jsonb_typeof(stats_snapshot) = 'array'),
  went_well text not null default '' check (length(went_well) <= 4000),
  avoided text not null default '' check (length(avoided) <= 4000),
  change_next text not null default '' check (length(change_next) <= 4000),
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, week_start),
  check (extract(isodow from week_start) = 1)
);
create index weekly_reviews_workspace_week_idx on public.weekly_reviews(workspace_id, week_start desc);
create trigger weekly_reviews_updated_at before update on public.weekly_reviews
  for each row execute function public.set_updated_at();

create table public.weekly_review_priorities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  review_id uuid not null,
  life_area_id uuid not null,
  title text not null check (length(trim(title)) between 1 and 200),
  sort_order smallint not null default 1 check (sort_order between 1 and 3),
  task_id uuid,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, review_id, life_area_id, sort_order),
  foreign key (workspace_id, review_id) references public.weekly_reviews(workspace_id, id) on delete cascade,
  foreign key (workspace_id, life_area_id) references public.life_areas(workspace_id, id) on delete restrict,
  foreign key (workspace_id, task_id) references public.tasks(workspace_id, id) on delete set null (task_id)
);
create index weekly_review_priorities_review_idx on public.weekly_review_priorities(workspace_id, review_id, life_area_id, sort_order);
create trigger weekly_review_priorities_updated_at before update on public.weekly_review_priorities
  for each row execute function public.set_updated_at();

create or replace function public.enforce_weekly_priority_limit()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_workspace_id uuid;
  v_week_start date;
  v_today date;
  v_count integer;
  v_review_id uuid;
  v_area_id uuid;
  v_row_id uuid;
begin
  if tg_op = 'DELETE' then
    v_workspace_id := old.workspace_id; v_review_id := old.review_id; v_area_id := old.life_area_id; v_row_id := old.id;
  else
    v_workspace_id := new.workspace_id; v_review_id := new.review_id; v_area_id := new.life_area_id; v_row_id := new.id;
  end if;
  select r.workspace_id, r.week_start, (now() at time zone w.timezone)::date
  into v_workspace_id, v_week_start, v_today
  from public.weekly_reviews r join public.workspaces w on w.id = r.workspace_id
  where r.id = v_review_id and r.workspace_id = v_workspace_id;
  if not found then raise exception 'Review not found' using errcode = '23503'; end if;
  if v_today >= v_week_start + 14 then raise exception 'Weekly review is locked' using errcode = '55000'; end if;
  if tg_op = 'DELETE' then return old; end if;
  perform pg_advisory_xact_lock(hashtext(v_review_id::text), hashtext(v_area_id::text));
  select count(*)::integer into v_count from public.weekly_review_priorities p
  where p.workspace_id = v_workspace_id and p.review_id = v_review_id and p.life_area_id = v_area_id
    and p.id is distinct from v_row_id;
  if v_count >= 3 then raise exception 'A life area can have at most three priorities' using errcode = '23514'; end if;
  return new;
end;
$$;
create trigger weekly_review_priorities_limit before insert or update or delete
  on public.weekly_review_priorities for each row execute function public.enforce_weekly_priority_limit();

create or replace function public.weekly_stats(p_week_start date)
returns table (
  workspace_id uuid, life_area_id uuid, tasks_completed integer, tasks_open_overdue integer,
  habit_done integer, habit_target integer, goals_moved integer, goals_neglected integer, wins_count integer
)
language sql stable security invoker set search_path = '' as $$
with viewer_workspaces as (
  select wm.workspace_id, w.timezone from public.workspace_members wm
  join public.workspaces w on w.id = wm.workspace_id where wm.user_id = (select auth.uid())
), completed as (
  select l.workspace_id, l.goal_id, t.id task_id from public.task_goal_links l
  join public.tasks t on t.workspace_id = l.workspace_id and t.id = l.task_id
  join viewer_workspaces vw on vw.workspace_id = t.workspace_id
  where t.status = 'completed'
    and (t.completed_at at time zone vw.timezone)::date >= p_week_start
    and (t.completed_at at time zone vw.timezone)::date < p_week_start + 7
), task_area as (
  select distinct c.workspace_id, g.life_area_id, c.task_id from completed c
  join public.goals g on g.workspace_id = c.workspace_id and g.id = c.goal_id
), habit_counts as (
  select a.workspace_id, a.life_area_id, sum(a.done)::integer as done from (
    select hs.workspace_id, hs.life_area_id, sum(hs.habits_done)::integer as done
    from public.habit_stats_public hs join viewer_workspaces vw on vw.workspace_id = hs.workspace_id
    where hs.log_date >= p_week_start and hs.log_date < p_week_start + 7
    group by hs.workspace_id, hs.life_area_id
    union all
    select h.workspace_id, h.life_area_id, count(*) filter (where l.done)::integer as done
    from public.habits h join public.life_areas la on la.workspace_id = h.workspace_id and la.id = h.life_area_id
    join public.habit_logs l on l.workspace_id = h.workspace_id and l.habit_id = h.id
      and l.log_date >= p_week_start and l.log_date < p_week_start + 7
    join viewer_workspaces vw on vw.workspace_id = h.workspace_id
    where h.active and (h.is_private or la.is_private)
    group by h.workspace_id, h.life_area_id
  ) a group by a.workspace_id, a.life_area_id
), area_habit_target as (
  select h.workspace_id, h.life_area_id,
    sum(case h.schedule_type when 'daily' then 7 when 'weekdays' then cardinality(h.weekdays) else h.target_per_week end)::integer as target
  from public.habits h join public.life_areas la on la.workspace_id = h.workspace_id and la.id = h.life_area_id
  join viewer_workspaces vw on vw.workspace_id = h.workspace_id
  where h.active
  group by h.workspace_id, h.life_area_id
), goal_counts as (
  select g.workspace_id, g.life_area_id,
    count(*) filter (where (ga.last_activity_at at time zone vw.timezone)::date >= p_week_start
      and (ga.last_activity_at at time zone vw.timezone)::date < p_week_start + 7)::integer as moved,
    count(*) filter (where ga.neglected)::integer as neglected
  from public.goals g join public.goal_activity ga on ga.workspace_id = g.workspace_id and ga.goal_id = g.id
  join viewer_workspaces vw on vw.workspace_id = g.workspace_id
  where g.status = 'active' group by g.workspace_id, g.life_area_id
), open_tasks as (
  select distinct t.workspace_id, g.life_area_id, t.id task_id from public.tasks t
  join public.task_goal_links l on l.workspace_id = t.workspace_id and l.task_id = t.id
  join public.goals g on g.workspace_id = l.workspace_id and g.id = l.goal_id
  where t.status = 'open' and t.due_date < p_week_start + 7
), wins as (
  select wi.workspace_id, wi.life_area_id, count(*)::integer as total from public.wins wi
  join viewer_workspaces vw on vw.workspace_id = wi.workspace_id
  where wi.achieved_on >= p_week_start and wi.achieved_on < p_week_start + 7
  group by wi.workspace_id, wi.life_area_id
)
select la.workspace_id, la.id,
  (select count(distinct ta.task_id)::integer from task_area ta where ta.workspace_id = la.workspace_id and ta.life_area_id = la.id),
  (select count(distinct ot.task_id)::integer from open_tasks ot where ot.workspace_id = la.workspace_id and ot.life_area_id = la.id),
  coalesce(hc.done, 0), coalesce(ht.target, 0), coalesce(gc.moved, 0), coalesce(gc.neglected, 0), coalesce(w.total, 0)
from public.life_areas la join viewer_workspaces vw on vw.workspace_id = la.workspace_id
left join habit_counts hc on hc.workspace_id = la.workspace_id and hc.life_area_id = la.id
left join area_habit_target ht on ht.workspace_id = la.workspace_id and ht.life_area_id = la.id
left join goal_counts gc on gc.workspace_id = la.workspace_id and gc.life_area_id = la.id
left join wins w on w.workspace_id = la.workspace_id and w.life_area_id = la.id
where p_week_start is not null and extract(isodow from p_week_start) = 1;
$$;
revoke all on function public.weekly_stats(date) from public, anon;
grant execute on function public.weekly_stats(date) to authenticated;

create or replace function public.balance_scores(p_week_start date)
returns table (workspace_id uuid, life_area_id uuid, effort integer, balance_percent numeric)
language sql stable security invoker set search_path = '' as $$
with viewer_workspaces as (
  select wm.workspace_id, w.timezone from public.workspace_members wm
  join public.workspaces w on w.id = wm.workspace_id where wm.user_id = (select auth.uid())
), effort_by_area as (
  select la.workspace_id, la.id life_area_id,
    coalesce((select count(distinct t.id)::integer from public.tasks t
      join public.task_goal_links l on l.workspace_id = t.workspace_id and l.task_id = t.id
      join public.goals g on g.workspace_id = l.workspace_id and g.id = l.goal_id
      where t.workspace_id = la.workspace_id and g.life_area_id = la.id and t.status = 'completed'
        and (t.completed_at at time zone vw.timezone)::date >= p_week_start
        and (t.completed_at at time zone vw.timezone)::date < p_week_start + 7), 0)
    + coalesce((select count(*)::integer from public.habits h join public.habit_logs l
      on l.workspace_id = h.workspace_id and l.habit_id = h.id
      where h.workspace_id = la.workspace_id and h.life_area_id = la.id and l.done
        and l.log_date >= p_week_start and l.log_date < p_week_start + 7), 0) as effort
  from public.life_areas la join viewer_workspaces vw on vw.workspace_id = la.workspace_id
), totals as (select sum(effort)::numeric total_effort from effort_by_area)
select e.workspace_id, e.life_area_id, e.effort,
  case when t.total_effort > 0 then (e.effort::numeric * 100 / t.total_effort) else 0::numeric end
from effort_by_area e cross join totals t
where p_week_start is not null and extract(isodow from p_week_start) = 1;
$$;
revoke all on function public.balance_scores(date) from public, anon;
grant execute on function public.balance_scores(date) to authenticated;

-- Only this RPC can write a snapshot; it contains area IDs and counts, never labels or notes.
create or replace function public.save_weekly_review(
  p_week_start date, p_went_well text, p_avoided text, p_change_next text
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_workspace_id uuid;
  v_timezone text;
  v_today date;
  v_review_id uuid;
  v_snapshot jsonb;
begin
  select wm.workspace_id, w.timezone into v_workspace_id, v_timezone
  from public.workspace_members wm join public.workspaces w on w.id = wm.workspace_id
  where wm.user_id = (select auth.uid()) order by wm.created_at limit 1;
  if v_workspace_id is null then raise exception 'Workspace membership required' using errcode = '42501'; end if;
  if p_week_start is null or extract(isodow from p_week_start) <> 1 then
    raise exception 'Review week must start on Monday' using errcode = '22023';
  end if;
  v_today := (now() at time zone v_timezone)::date;
  if p_week_start > v_today or v_today >= p_week_start + 14 then
    raise exception 'Review week is outside its editable period' using errcode = '55000';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_workspace_id::text), hashtext(p_week_start::text));
  select jsonb_agg(jsonb_build_object(
    'life_area_id', s.life_area_id, 'tasks_completed', s.tasks_completed,
    'tasks_open_overdue', s.tasks_open_overdue, 'habit_done', s.habit_done, 'habit_target', s.habit_target,
    'goals_moved', s.goals_moved, 'goals_neglected', s.goals_neglected, 'wins_count', s.wins_count
  ) order by s.life_area_id) into v_snapshot from public.weekly_stats(p_week_start) s where s.workspace_id = v_workspace_id;
  insert into public.weekly_reviews(workspace_id, week_start, stats_snapshot, went_well, avoided, change_next)
  values (v_workspace_id, p_week_start, coalesce(v_snapshot, '[]'::jsonb), coalesce(p_went_well, ''), coalesce(p_avoided, ''), coalesce(p_change_next, ''))
  on conflict (workspace_id, week_start) do update set
    went_well = excluded.went_well, avoided = excluded.avoided, change_next = excluded.change_next,
    updated_at = now()
  returning id into v_review_id;
  return v_review_id;
end;
$$;
revoke all on function public.save_weekly_review(date, text, text, text) from public, anon;
grant execute on function public.save_weekly_review(date, text, text, text) to authenticated;

create or replace function public.create_weekly_priority_tasks(p_review_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_workspace_id uuid;
  v_count integer := 0;
  v_priority record;
  v_task_id uuid;
begin
  select r.workspace_id into v_workspace_id from public.weekly_reviews r where r.id = p_review_id;
  if v_workspace_id is null or not public.is_workspace_member(v_workspace_id) then
    raise exception 'Workspace membership required' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_workspace_id::text), hashtext(p_review_id::text));
  for v_priority in select p.id, p.title, p.due_date from public.weekly_review_priorities p
    where p.workspace_id = v_workspace_id and p.review_id = p_review_id and p.task_id is null
    order by p.life_area_id, p.sort_order
  loop
    insert into public.tasks(workspace_id, title, status, priority, due_date)
    values (v_workspace_id, v_priority.title, 'open', 'normal', v_priority.due_date)
    returning id into v_task_id;
    update public.weekly_review_priorities set task_id = v_task_id
    where id = v_priority.id and workspace_id = v_workspace_id and task_id is null;
    if found then v_count := v_count + 1; end if;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.create_weekly_priority_tasks(uuid) from public, anon;
grant execute on function public.create_weekly_priority_tasks(uuid) to authenticated;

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
  if tg_op = 'DELETE' then
    v_workspace_id := old.workspace_id; v_week_start := old.week_start;
  else
    v_workspace_id := new.workspace_id; v_week_start := new.week_start;
  end if;
  select w.timezone into v_timezone from public.workspaces w where w.id = v_workspace_id;
  v_today := (now() at time zone v_timezone)::date;
  if v_today >= v_week_start + 14 then raise exception 'Weekly review is locked' using errcode = '55000'; end if;
  if tg_op = 'DELETE' then return old; end if;
  if v_week_start > v_today then raise exception 'Review week cannot be in the future' using errcode = '22023'; end if;
  if tg_op = 'UPDATE' and new.stats_snapshot is distinct from old.stats_snapshot then
    raise exception 'Review stats snapshot is frozen' using errcode = '55000';
  end if;
  if jsonb_typeof(new.stats_snapshot) <> 'array' then
    raise exception 'Review snapshot must contain counts only' using errcode = '23514';
  end if;
  for v_entry in select value from jsonb_array_elements(new.stats_snapshot) loop
    if jsonb_typeof(v_entry) <> 'object'
      or v_entry - array['life_area_id','tasks_completed','tasks_open_overdue','habit_done','habit_target','goals_moved','goals_neglected','wins_count'] <> '{}'::jsonb
      or not (v_entry ?& array['life_area_id','tasks_completed','tasks_open_overdue','habit_done','habit_target','goals_moved','goals_neglected','wins_count'])
      or jsonb_typeof(v_entry->'life_area_id') <> 'string' then
      raise exception 'Review snapshot must contain counts only' using errcode = '23514';
    end if;
    foreach v_count_key in array array['tasks_completed','tasks_open_overdue','habit_done','habit_target','goals_moved','goals_neglected','wins_count'] loop
      if jsonb_typeof(v_entry->v_count_key) <> 'number' or (v_entry->>v_count_key)::numeric < 0
        or (v_entry->>v_count_key)::numeric <> trunc((v_entry->>v_count_key)::numeric) then
        raise exception 'Review snapshot must contain counts only' using errcode = '23514';
      end if;
    end loop;
    perform (v_entry->>'life_area_id')::uuid;
  end loop;
  return new;
end;
$$;
create trigger weekly_reviews_guard before insert or update or delete on public.weekly_reviews
  for each row execute function public.validate_weekly_review_write();

alter table public.weekly_reviews enable row level security;
alter table public.weekly_review_priorities enable row level security;
create policy weekly_reviews_select on public.weekly_reviews for select to authenticated using (public.is_workspace_member(workspace_id));
create policy weekly_reviews_insert on public.weekly_reviews for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy weekly_reviews_update on public.weekly_reviews for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy weekly_reviews_delete on public.weekly_reviews for delete to authenticated using (public.is_workspace_member(workspace_id));
create policy weekly_review_priorities_select on public.weekly_review_priorities for select to authenticated using (public.is_workspace_member(workspace_id));
create policy weekly_review_priorities_insert on public.weekly_review_priorities for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy weekly_review_priorities_update on public.weekly_review_priorities for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy weekly_review_priorities_delete on public.weekly_review_priorities for delete to authenticated using (public.is_workspace_member(workspace_id));

grant select, delete on public.weekly_reviews to authenticated;
grant select, insert, update, delete on public.weekly_review_priorities to authenticated;
