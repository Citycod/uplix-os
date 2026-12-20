-- M6: workspace-scoped people, private interaction notes, and follow-up stats.
create table public.people (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 160),
  relationship_tag text not null default 'other'
    check (relationship_tag in ('mentor','friend','peer','client','family','fellowship','other')),
  contact_rhythm_days integer check (contact_rhythm_days is null or contact_rhythm_days between 7 and 365),
  last_contact_at timestamptz,
  next_followup_at date,
  snoozed_until date,
  notes text check (notes is null or length(notes) <= 4000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);
create index people_workspace_active_idx on public.people(workspace_id, archived_at, name);
create index people_workspace_followup_idx on public.people(workspace_id, next_followup_at) where archived_at is null;
create trigger people_updated_at before update on public.people
  for each row execute function public.set_updated_at();

create table public.interactions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  person_id uuid not null,
  occurred_at timestamptz not null default now(),
  kind text not null check (kind in ('call','message','meeting','event','other')),
  note text check (note is null or length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, person_id) references public.people(workspace_id, id) on delete cascade
);
create index interactions_person_timeline_idx on public.interactions(workspace_id, person_id, occurred_at desc);
create trigger interactions_updated_at before update on public.interactions
  for each row execute function public.set_updated_at();

alter table public.people enable row level security;
alter table public.interactions enable row level security;
create policy people_select on public.people for select to authenticated using (public.is_workspace_member(workspace_id));
create policy people_insert on public.people for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy people_update on public.people for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy people_delete on public.people for delete to authenticated using (public.is_workspace_member(workspace_id));
create policy interactions_select on public.interactions for select to authenticated using (public.is_workspace_member(workspace_id));
create policy interactions_insert on public.interactions for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy interactions_update on public.interactions for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy interactions_delete on public.interactions for delete to authenticated using (public.is_workspace_member(workspace_id));

-- Keep the cached last-contact timestamp in sync for inserts, edits, and deletes.
create or replace function public.sync_person_last_contact()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_workspace_id uuid;
  v_person_id uuid;
begin
  if tg_op <> 'INSERT' then
    v_workspace_id := old.workspace_id;
    v_person_id := old.person_id;
    update public.people p set last_contact_at = (
      select max(i.occurred_at) from public.interactions i
      where i.workspace_id = v_workspace_id and i.person_id = v_person_id
    ) where p.workspace_id = v_workspace_id and p.id = v_person_id;
  end if;
  if tg_op <> 'DELETE' then
    v_workspace_id := new.workspace_id;
    v_person_id := new.person_id;
    update public.people p set last_contact_at = (
      select max(i.occurred_at) from public.interactions i
      where i.workspace_id = v_workspace_id and i.person_id = v_person_id
    ) where p.workspace_id = v_workspace_id and p.id = v_person_id;
  end if;
  return null;
end;
$$;
create trigger interactions_sync_last_contact after insert or update or delete on public.interactions
  for each row execute function public.sync_person_last_contact();

create or replace function public.log_interaction(
  p_person_id uuid, p_kind text, p_note text default null, p_occurred_at timestamptz default now()
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_workspace_id uuid;
  v_interaction_id uuid;
begin
  select p.workspace_id into v_workspace_id from public.people p where p.id = p_person_id for update;
  if v_workspace_id is null or not public.is_workspace_member(v_workspace_id) then
    raise exception 'Workspace membership required' using errcode = '42501';
  end if;
  insert into public.interactions(workspace_id, person_id, kind, note, occurred_at)
  values (v_workspace_id, p_person_id, p_kind, p_note, p_occurred_at)
  returning id into v_interaction_id;
  return v_interaction_id;
end;
$$;
revoke all on function public.log_interaction(uuid, text, text, timestamptz) from public, anon;
grant execute on function public.log_interaction(uuid, text, text, timestamptz) to authenticated;

-- The view calculates the day independently for every workspace.
create view public.people_due with (security_invoker = true) as
select p.*, d.today,
  case
    when p.next_followup_at <= d.today and
      (p.last_contact_at is null or p.contact_rhythm_days is null or
       p.next_followup_at <= (p.last_contact_at at time zone w.timezone)::date + p.contact_rhythm_days)
      then p.next_followup_at
    when p.contact_rhythm_days is not null and p.last_contact_at is not null
      then (p.last_contact_at at time zone w.timezone)::date + p.contact_rhythm_days
    else p.next_followup_at
  end as due_on
from public.people p
join public.workspaces w on w.id = p.workspace_id
cross join lateral (select (now() at time zone w.timezone)::date as today) d
where p.archived_at is null
  and (p.snoozed_until is null or p.snoozed_until <= d.today)
  and (
    (p.next_followup_at is not null and p.next_followup_at <= d.today)
    or (p.contact_rhythm_days is not null and p.last_contact_at is not null
      and (p.last_contact_at at time zone w.timezone)::date + p.contact_rhythm_days <= d.today)
  );
grant select on public.people_due to authenticated;

-- Return-type expansion requires dropping and recreating the M5 function.
drop function public.weekly_stats(date);
create function public.weekly_stats(p_week_start date)
returns table (
  workspace_id uuid, life_area_id uuid, tasks_completed integer, tasks_open_overdue integer,
  habit_done integer, habit_target integer, goals_moved integer, goals_neglected integer, wins_count integer,
  people_contacted_in_rhythm integer, people_overdue integer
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
  where h.active group by h.workspace_id, h.life_area_id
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
), contact_events as (
  select p.workspace_id, p.id person_id, p.contact_rhythm_days, i.occurred_at,
    lag(i.occurred_at) over (partition by p.workspace_id, p.id order by i.occurred_at) previous_contact
  from public.people p join public.interactions i on i.workspace_id = p.workspace_id and i.person_id = p.id
  join viewer_workspaces vw on vw.workspace_id = p.workspace_id
  join public.life_areas la on la.workspace_id = p.workspace_id and la.key = 'social'
  where p.archived_at is null and p.contact_rhythm_days is not null
), people_stats as (
  select la.workspace_id, la.id life_area_id,
    (select count(distinct ce.person_id)::integer from contact_events ce
      where ce.workspace_id = la.workspace_id
        and (ce.occurred_at at time zone vw.timezone)::date >= p_week_start
        and (ce.occurred_at at time zone vw.timezone)::date < p_week_start + 7
        and (ce.previous_contact is null or ce.occurred_at <= ce.previous_contact + ce.contact_rhythm_days * interval '1 day')) contacted,
    (select count(*)::integer from public.people p
      where p.workspace_id = la.workspace_id and p.archived_at is null
        and (p.snoozed_until is null or p.snoozed_until < p_week_start + 7)
        and ((p.next_followup_at is not null and p.next_followup_at < p_week_start + 7)
          or (p.contact_rhythm_days is not null and p.last_contact_at is not null
            and (p.last_contact_at at time zone vw.timezone)::date + p.contact_rhythm_days < p_week_start + 7))) overdue
  from public.life_areas la join viewer_workspaces vw on vw.workspace_id = la.workspace_id
  where la.key = 'social'
)
select la.workspace_id, la.id,
  (select count(distinct ta.task_id)::integer from task_area ta where ta.workspace_id = la.workspace_id and ta.life_area_id = la.id),
  (select count(distinct ot.task_id)::integer from open_tasks ot where ot.workspace_id = la.workspace_id and ot.life_area_id = la.id),
  coalesce(hc.done, 0), coalesce(ht.target, 0), coalesce(gc.moved, 0), coalesce(gc.neglected, 0), coalesce(w.total, 0),
  coalesce(ps.contacted, 0), coalesce(ps.overdue, 0)
from public.life_areas la join viewer_workspaces vw on vw.workspace_id = la.workspace_id
left join habit_counts hc on hc.workspace_id = la.workspace_id and hc.life_area_id = la.id
left join area_habit_target ht on ht.workspace_id = la.workspace_id and ht.life_area_id = la.id
left join goal_counts gc on gc.workspace_id = la.workspace_id and gc.life_area_id = la.id
left join wins w on w.workspace_id = la.workspace_id and w.life_area_id = la.id
left join people_stats ps on ps.workspace_id = la.workspace_id and ps.life_area_id = la.id
where p_week_start is not null and extract(isodow from p_week_start) = 1;
$$;
revoke all on function public.weekly_stats(date) from public, anon;
grant execute on function public.weekly_stats(date) to authenticated;
