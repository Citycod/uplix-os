-- M4: habits, private logs, daily reflections, and wins.
create or replace function public.valid_weekdays(p_days smallint[])
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(cardinality(p_days) between 1 and 7 and
    (select count(*) = count(distinct d) and min(d) >= 1 and max(d) <= 7 from unnest(p_days) as d), false);
$$;
create table public.habits (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  life_area_id uuid not null, name text not null check (length(trim(name)) between 1 and 160),
  schedule_type text not null default 'daily' check (schedule_type in ('daily', 'weekdays', 'times_per_week')),
  weekdays smallint[], target_per_week smallint, is_private boolean not null default false,
  active boolean not null default true, sort_order integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(workspace_id,id),
  foreign key (workspace_id,life_area_id) references public.life_areas(workspace_id,id) on delete restrict,
  check ((schedule_type='daily' and weekdays is null and target_per_week is null)
    or (schedule_type='weekdays' and public.valid_weekdays(weekdays) and target_per_week is null)
    or (schedule_type='times_per_week' and weekdays is null and target_per_week between 1 and 7))
);
create index habits_workspace_active_idx on public.habits(workspace_id,active,sort_order);
create trigger habits_updated_at before update on public.habits for each row execute function public.set_updated_at();
create or replace function public.enforce_habit_privacy() returns trigger language plpgsql set search_path='' as $$
begin
  if exists(select 1 from public.life_areas a where a.workspace_id=new.workspace_id and a.id=new.life_area_id and a.is_private) then new.is_private=true; end if;
  return new;
end; $$;
create trigger habits_area_privacy before insert or update of life_area_id,is_private on public.habits for each row execute function public.enforce_habit_privacy();

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  habit_id uuid not null, log_date date not null, done boolean not null default true, note text check(note is null or length(note)<=2000),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(workspace_id,id),
  unique(workspace_id,habit_id,log_date), foreign key(workspace_id,habit_id) references public.habits(workspace_id,id) on delete cascade
);
create index habit_logs_habit_date_idx on public.habit_logs(workspace_id,habit_id,log_date desc);
create trigger habit_logs_updated_at before update on public.habit_logs for each row execute function public.set_updated_at();
create or replace function public.validate_habit_log_date() returns trigger language plpgsql set search_path='' as $$
declare v_timezone text;
begin
  select w.timezone into v_timezone from public.workspaces w where w.id=new.workspace_id;
  if new.log_date>(now() at time zone v_timezone)::date then raise exception 'Habit logs cannot be in the future' using errcode='23514'; end if;
  return new;
end; $$;
create trigger habit_logs_validate_date before insert or update of log_date,workspace_id on public.habit_logs for each row execute function public.validate_habit_log_date();

create table public.daily_entries (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entry_date date not null, did text not null default '' check(length(did)<=4000), carries_over text not null default '' check(length(carries_over)<=4000),
  win text not null default '' check(length(win)<=2000), mood smallint check(mood is null or mood between 1 and 5),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(workspace_id,id), unique(workspace_id,entry_date)
);
create index daily_entries_workspace_date_idx on public.daily_entries(workspace_id,entry_date desc);
create trigger daily_entries_updated_at before update on public.daily_entries for each row execute function public.set_updated_at();

create table public.wins (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check(length(trim(title)) between 1 and 300), life_area_id uuid, achieved_on date not null,
  source text not null default 'manual' check(source in ('manual','task','goal','habit')), source_id uuid,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(workspace_id,id),
  foreign key(workspace_id,life_area_id) references public.life_areas(workspace_id,id) on delete set null (life_area_id)
);
create unique index wins_workspace_source_uq on public.wins(workspace_id,source,source_id) where source_id is not null;
create index wins_workspace_achieved_idx on public.wins(workspace_id,achieved_on desc,created_at desc);
create trigger wins_updated_at before update on public.wins for each row execute function public.set_updated_at();

alter table public.habits enable row level security; alter table public.habit_logs enable row level security;
alter table public.daily_entries enable row level security; alter table public.wins enable row level security;
create policy habits_select on public.habits for select to authenticated using(public.is_workspace_member(workspace_id));
create policy habits_insert on public.habits for insert to authenticated with check(public.is_workspace_member(workspace_id));
create policy habits_update on public.habits for update to authenticated using(public.is_workspace_member(workspace_id)) with check(public.is_workspace_member(workspace_id));
create policy habits_delete on public.habits for delete to authenticated using(public.is_workspace_member(workspace_id));
create policy habit_logs_select on public.habit_logs for select to authenticated using(public.is_workspace_member(workspace_id));
create policy habit_logs_insert on public.habit_logs for insert to authenticated with check(public.is_workspace_member(workspace_id));
create policy habit_logs_update on public.habit_logs for update to authenticated using(public.is_workspace_member(workspace_id)) with check(public.is_workspace_member(workspace_id));
create policy habit_logs_delete on public.habit_logs for delete to authenticated using(public.is_workspace_member(workspace_id));
create policy daily_entries_select on public.daily_entries for select to authenticated using(public.is_workspace_member(workspace_id));
create policy daily_entries_insert on public.daily_entries for insert to authenticated with check(public.is_workspace_member(workspace_id));
create policy daily_entries_update on public.daily_entries for update to authenticated using(public.is_workspace_member(workspace_id)) with check(public.is_workspace_member(workspace_id));
create policy daily_entries_delete on public.daily_entries for delete to authenticated using(public.is_workspace_member(workspace_id));
create policy wins_select on public.wins for select to authenticated using(public.is_workspace_member(workspace_id));
create policy wins_insert on public.wins for insert to authenticated with check(public.is_workspace_member(workspace_id));
create policy wins_update on public.wins for update to authenticated using(public.is_workspace_member(workspace_id)) with check(public.is_workspace_member(workspace_id));
create policy wins_delete on public.wins for delete to authenticated using(public.is_workspace_member(workspace_id));

create or replace function public.habit_streaks_on(p_today date)
returns table(workspace_id uuid,habit_id uuid,current_streak integer,longest_streak integer,week_done integer,week_target integer)
language sql stable security invoker set search_path='' as $$
with base as (
 select h.workspace_id,h.id habit_id,h.schedule_type,h.weekdays,h.target_per_week,p_today today,
 p_today-(extract(isodow from p_today)::integer-1) current_week,
 coalesce((select min(l.log_date) from public.habit_logs l where l.workspace_id=h.workspace_id and l.habit_id=h.id),p_today) first_log
 from public.habits h
), calendar as (
 select b.*,s::date calendar_day from base b cross join lateral generate_series(b.first_log,p_today,interval '1 day') s
), scheduled as (
 select c.workspace_id,c.habit_id,c.schedule_type,c.weekdays,c.target_per_week,c.today,c.current_week,c.calendar_day,coalesce(l.done,false) done
 from calendar c left join public.habit_logs l on l.workspace_id=c.workspace_id and l.habit_id=c.habit_id and l.log_date=c.calendar_day
 where c.schedule_type='daily' or (c.schedule_type='weekdays' and extract(isodow from c.calendar_day)::smallint=any(c.weekdays))
), day_runs as (
 select s.*,sum(case when s.done then 0 else 1 end) over(partition by s.workspace_id,s.habit_id order by s.calendar_day) run_id,
 sum(case when s.done or s.calendar_day=s.today then 0 else 1 end) over(partition by s.workspace_id,s.habit_id order by s.calendar_day desc) reverse_misses from scheduled s
), day_groups as (
 select d.workspace_id,d.habit_id,d.run_id,count(*) filter(where d.done)::integer run_length,
 count(*) filter(where d.done and d.reverse_misses=0)::integer current_length
 from day_runs d group by d.workspace_id,d.habit_id,d.run_id
), day_stats as (
 select b.workspace_id,b.habit_id,coalesce(max(r.run_length),0)::integer longest_streak,coalesce(max(r.current_length),0)::integer current_streak
 from base b left join day_groups r on r.workspace_id=b.workspace_id and r.habit_id=b.habit_id group by b.workspace_id,b.habit_id
), week_counts as (
 select b.workspace_id,b.habit_id,b.schedule_type,b.target_per_week,b.today,b.current_week,
 coalesce(sum(case when l.done and l.log_date>=b.current_week and l.log_date<=b.today then 1 else 0 end),0)::integer week_done,
 case b.schedule_type when 'daily' then 7 when 'weekdays' then cardinality(b.weekdays) else b.target_per_week end::integer week_target,
 coalesce(min(l.log_date),b.current_week)::date first_activity
 from base b left join public.habit_logs l on l.workspace_id=b.workspace_id and l.habit_id=b.habit_id and l.done and l.log_date<=b.today
 group by b.workspace_id,b.habit_id,b.schedule_type,b.target_per_week,b.weekdays,b.today,b.current_week
), week_calendar as (
 select w.*,d::date week_start from week_counts w cross join lateral generate_series(w.first_activity-(extract(isodow from w.first_activity)::integer-1),w.current_week,interval '7 days') d
), week_status as (
 select c.workspace_id,c.habit_id,c.schedule_type,c.target_per_week,c.today,c.current_week,c.week_done,c.week_target,c.week_start,
 coalesce(count(l.id) filter(where l.done),0)::integer completed,coalesce(count(l.id) filter(where l.done),0)>=c.week_target hit_target
 from week_calendar c left join public.habit_logs l on l.workspace_id=c.workspace_id and l.habit_id=c.habit_id
 and l.log_date>=c.week_start and l.log_date<c.week_start+7 and l.log_date<=c.today
 group by c.workspace_id,c.habit_id,c.schedule_type,c.target_per_week,c.today,c.current_week,c.week_done,c.week_target,c.week_start
), week_runs as (
 select s.*,sum(case when s.hit_target then 0 else 1 end) over(partition by s.workspace_id,s.habit_id order by s.week_start) run_id,
 sum(case when s.hit_target or s.week_start=s.current_week then 0 else 1 end) over(partition by s.workspace_id,s.habit_id order by s.week_start desc) reverse_misses from week_status s
), week_groups as (
 select s.workspace_id,s.habit_id,s.run_id,count(*) filter(where s.hit_target)::integer run_length,
 count(*) filter(where s.hit_target and s.reverse_misses=0)::integer current_length
 from week_runs s group by s.workspace_id,s.habit_id,s.run_id
), week_stats as (
 select w.workspace_id,w.habit_id,coalesce(max(r.run_length),0)::integer longest_streak,coalesce(max(r.current_length),0)::integer current_streak,w.week_done,w.week_target
 from week_counts w left join week_groups r on r.workspace_id=w.workspace_id and r.habit_id=w.habit_id
 group by w.workspace_id,w.habit_id,w.week_done,w.week_target
)
select b.workspace_id,b.habit_id,case when b.schedule_type='times_per_week' then ws.current_streak else ds.current_streak end,
case when b.schedule_type='times_per_week' then ws.longest_streak else ds.longest_streak end,ws.week_done,ws.week_target
from base b join day_stats ds on ds.workspace_id=b.workspace_id and ds.habit_id=b.habit_id
join week_stats ws on ws.workspace_id=b.workspace_id and ws.habit_id=b.habit_id;
$$;

create view public.habit_streaks with (security_invoker=true) as
select h.workspace_id,h.id habit_id,s.current_streak,s.longest_streak,s.week_done,s.week_target
from public.habits h join public.workspaces w on w.id=h.workspace_id
join lateral public.habit_streaks_on((now() at time zone w.timezone)::date) s on s.workspace_id=h.workspace_id and s.habit_id=h.id;

create view public.habit_stats_public with (security_invoker=true) as
select h.workspace_id,h.life_area_id,l.log_date,count(distinct h.id)::integer habits_logged,
(count(distinct h.id) filter(where l.done))::integer habits_done
from public.habits h join public.life_areas a on a.workspace_id=h.workspace_id and a.id=h.life_area_id
join public.habit_logs l on l.workspace_id=h.workspace_id and l.habit_id=h.id
where not h.is_private and not a.is_private
group by h.workspace_id,h.life_area_id,l.log_date;
grant select on public.habit_streaks,public.habit_stats_public to authenticated;
