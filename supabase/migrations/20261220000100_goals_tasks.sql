-- M2: goals and tasks. All references are scoped to the owning workspace.

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  life_area_id uuid not null,
  parent_goal_id uuid,
  title text not null check (length(trim(title)) between 1 and 200),
  why text,
  period_type text not null check (period_type in ('year', 'quarter', 'month', 'week')),
  start_date date not null,
  due_date date not null,
  status text not null default 'active' check (status in ('active', 'completed', 'paused', 'dropped')),
  metric_type text not null default 'tasks' check (metric_type in ('tasks', 'count', 'amount', 'streak')),
  target_value bigint,
  current_value bigint not null default 0,
  unit text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, life_area_id) references public.life_areas (workspace_id, id) on delete restrict,
  foreign key (workspace_id, parent_goal_id) references public.goals (workspace_id, id) on delete cascade,
  check (due_date >= start_date),
  check (parent_goal_id is null or parent_goal_id <> id),
  check (target_value is null or target_value >= 0),
  check (current_value >= 0)
);
create index goals_workspace_area_period_idx on public.goals (workspace_id, life_area_id, period_type, start_date);
create index goals_parent_idx on public.goals (workspace_id, parent_goal_id) where parent_goal_id is not null;
create trigger goals_updated_at before update on public.goals
  for each row execute function public.set_updated_at();

create or replace function public.prevent_goal_cycle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.parent_goal_id is not null and exists (
    with recursive ancestors(id, parent_goal_id) as (
      select g.id, g.parent_goal_id from public.goals g
      where g.workspace_id = new.workspace_id and g.id = new.parent_goal_id
      union
      select p.id, p.parent_goal_id from public.goals p
      join ancestors a on p.id = a.parent_goal_id
      where p.workspace_id = new.workspace_id
    )
    select 1 from ancestors where id = new.id
  ) then
    raise exception 'Goal hierarchy cannot contain a cycle' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger goals_prevent_cycle before insert or update of parent_goal_id on public.goals
  for each row execute function public.prevent_goal_cycle();

create table public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  goal_id uuid not null,
  title text not null check (length(trim(title)) between 1 and 200),
  due_date date,
  status text not null default 'open' check (status in ('open', 'completed')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, goal_id) references public.goals (workspace_id, id) on delete cascade,
  check ((status = 'completed') = (completed_at is not null))
);
create index goal_milestones_goal_idx on public.goal_milestones (workspace_id, goal_id, due_date);
create trigger goal_milestones_updated_at before update on public.goal_milestones
  for each row execute function public.set_updated_at();

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  notes text,
  status text not null default 'open' check (status in ('open', 'completed', 'cancelled')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_date date,
  estimate_min integer check (estimate_min is null or estimate_min > 0),
  completed_at timestamptz,
  roll_count integer not null default 0 check (roll_count >= 0),
  is_top3_for date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  check ((status = 'completed') = (completed_at is not null))
);
create index tasks_workspace_due_idx on public.tasks (workspace_id, due_date, status);
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

create table public.task_goal_links (
  workspace_id uuid not null,
  task_id uuid not null,
  goal_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, task_id, goal_id),
  foreign key (workspace_id, task_id) references public.tasks (workspace_id, id) on delete cascade,
  foreign key (workspace_id, goal_id) references public.goals (workspace_id, id) on delete cascade
);
create index task_goal_links_goal_idx on public.task_goal_links (workspace_id, goal_id);
create trigger task_goal_links_updated_at before update on public.task_goal_links
  for each row execute function public.set_updated_at();

-- RLS: every operation requires membership in the row's workspace.
alter table public.goals enable row level security;
alter table public.goal_milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.task_goal_links enable row level security;

create policy goals_select on public.goals for select to authenticated using (public.is_workspace_member(workspace_id));
create policy goals_insert on public.goals for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy goals_update on public.goals for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy goals_delete on public.goals for delete to authenticated using (public.is_workspace_member(workspace_id));

create policy goal_milestones_select on public.goal_milestones for select to authenticated using (public.is_workspace_member(workspace_id));
create policy goal_milestones_insert on public.goal_milestones for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy goal_milestones_update on public.goal_milestones for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy goal_milestones_delete on public.goal_milestones for delete to authenticated using (public.is_workspace_member(workspace_id));

create policy tasks_select on public.tasks for select to authenticated using (public.is_workspace_member(workspace_id));
create policy tasks_insert on public.tasks for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy tasks_update on public.tasks for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy tasks_delete on public.tasks for delete to authenticated using (public.is_workspace_member(workspace_id));

create policy task_goal_links_select on public.task_goal_links for select to authenticated using (public.is_workspace_member(workspace_id));
create policy task_goal_links_insert on public.task_goal_links for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy task_goal_links_update on public.task_goal_links for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy task_goal_links_delete on public.task_goal_links for delete to authenticated using (public.is_workspace_member(workspace_id));

-- Roll up child goals first, then linked task completion, then explicit metric values.
create view public.goal_progress with (security_invoker = true) as
with recursive tree(workspace_id, root_id, node_id) as (
  select g.workspace_id, g.id, g.id from public.goals g
  union all
  select tree.workspace_id, tree.root_id, child.id from tree
  join public.goals child on child.workspace_id = tree.workspace_id and child.parent_goal_id = tree.node_id
), nodes as (
  select g.workspace_id, g.id,
    case when g.status = 'completed' then 100::numeric
      when g.metric_type = 'tasks' then coalesce(100::numeric * t.done / nullif(t.total, 0), 0)
      when g.target_value > 0 then least(100::numeric, (g.current_value::numeric / g.target_value) * 100)
      else 0::numeric end as progress_percent,
    t.total::integer as item_count
  from public.goals g
  left join lateral (
    select count(distinct task.id) as total, count(distinct task.id) filter (where task.status = 'completed') as done
    from public.task_goal_links l join public.tasks task on task.workspace_id = l.workspace_id and task.id = l.task_id
    where l.workspace_id = g.workspace_id and l.goal_id = g.id
  ) t on true
), leaves as (
  select tree.workspace_id, tree.root_id, nodes.progress_percent, nodes.item_count
  from tree join nodes on nodes.workspace_id = tree.workspace_id and nodes.id = tree.node_id
  where not exists (select 1 from public.goals child where child.workspace_id = tree.workspace_id and child.parent_goal_id = tree.node_id)
)
select g.workspace_id, g.id as goal_id, coalesce(avg(leaves.progress_percent), 0)::numeric as progress_percent,
  coalesce(sum(leaves.item_count), 0)::integer as item_count
from public.goals g left join leaves on leaves.workspace_id = g.workspace_id and leaves.root_id = g.id
group by g.workspace_id, g.id;

create view public.goal_activity with (security_invoker = true) as
with recursive tree(workspace_id, root_id, node_id) as (
  select g.workspace_id, g.id, g.id from public.goals g
  union all
  select tree.workspace_id, tree.root_id, child.id from tree
  join public.goals child on child.workspace_id = tree.workspace_id and child.parent_goal_id = tree.node_id
), nodes as (
  select g.workspace_id, g.id, greatest(g.updated_at, coalesce(max(greatest(t.created_at, t.updated_at)), '-infinity'::timestamptz)) as last_activity_at
  from public.goals g
  left join public.task_goal_links l on l.workspace_id = g.workspace_id and l.goal_id = g.id
  left join public.tasks t on t.workspace_id = l.workspace_id and t.id = l.task_id
  group by g.workspace_id, g.id, g.updated_at
)
select g.workspace_id, g.id as goal_id, max(nodes.last_activity_at) as last_activity_at,
  max(nodes.last_activity_at) < now() - interval '14 days' as neglected
from public.goals g join tree on tree.workspace_id = g.workspace_id and tree.root_id = g.id
join nodes on nodes.workspace_id = tree.workspace_id and nodes.id = tree.node_id
group by g.workspace_id, g.id;

grant select on public.goal_progress, public.goal_activity to authenticated;
