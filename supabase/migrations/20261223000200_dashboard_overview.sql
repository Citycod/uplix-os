-- M5: assemble the private dashboard in one workspace-scoped round trip.
create or replace function public.dashboard_overview(p_week_start date)
returns jsonb language sql stable security invoker set search_path = '' as $$
with viewer as (
  select wm.workspace_id, w.timezone, (now() at time zone w.timezone)::date as today
  from public.workspace_members wm join public.workspaces w on w.id = wm.workspace_id
  where wm.user_id = (select auth.uid()) order by wm.created_at limit 1
), area_data as (
  select la.id, la.name, la.color, la.sort_order, coalesce(bs.effort, 0) as effort,
    coalesce(bs.balance_percent, 0) as balance_percent
  from viewer v join public.life_areas la on la.workspace_id = v.workspace_id
  left join lateral public.balance_scores(p_week_start) bs on bs.workspace_id = la.workspace_id and bs.life_area_id = la.id
), habit_data as (
  select h.id, h.name, h.life_area_id, h.is_private,
    coalesce(s.current_streak, 0) as current_streak, coalesce(s.longest_streak, 0) as longest_streak,
    coalesce(s.week_done, 0) as week_done, coalesce(s.week_target, 0) as week_target
  from viewer v join public.habits h on h.workspace_id = v.workspace_id and h.active
  left join public.habit_streaks s on s.workspace_id = h.workspace_id and s.habit_id = h.id
), goal_data as (
  select g.id, g.title, g.life_area_id, g.period_type, g.due_date,
    coalesce(gp.progress_percent, 0) as progress_percent, coalesce(gp.item_count, 0) as item_count,
    la.name as area_name, la.color as area_color
  from viewer v join public.goals g on g.workspace_id = v.workspace_id and g.status = 'active'
  join public.life_areas la on la.workspace_id = g.workspace_id and la.id = g.life_area_id
  left join public.goal_progress gp on gp.workspace_id = g.workspace_id and gp.goal_id = g.id
), wins_data as (
  select wi.id, wi.title, wi.life_area_id, wi.achieved_on, la.name as area_name, la.color as area_color, wi.created_at
  from viewer v join public.wins wi on wi.workspace_id = v.workspace_id
  left join public.life_areas la on la.workspace_id = wi.workspace_id and la.id = wi.life_area_id
  order by wi.achieved_on desc, wi.created_at desc limit 5
)
select jsonb_build_object(
  'today', (select v.today from viewer v),
  'week_start', p_week_start,
  'review_week', p_week_start - 7,
  'review_needed', exists (
    select 1 from viewer v where extract(dow from v.today) in (0, 1)
      and not exists (select 1 from public.weekly_reviews r where r.workspace_id = v.workspace_id and r.week_start = p_week_start - 7)
  ),
  'areas', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'color', a.color, 'sort_order', a.sort_order, 'effort', a.effort, 'balance_percent', a.balance_percent) order by a.sort_order) from area_data a), '[]'::jsonb),
  'habits', coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'life_area_id', h.life_area_id, 'is_private', h.is_private, 'current_streak', h.current_streak, 'longest_streak', h.longest_streak, 'week_done', h.week_done, 'week_target', h.week_target) order by h.name) from habit_data h), '[]'::jsonb),
  'goals', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'life_area_id', g.life_area_id, 'period_type', g.period_type, 'due_date', g.due_date, 'progress_percent', g.progress_percent, 'item_count', g.item_count, 'area_name', g.area_name, 'area_color', g.area_color) order by g.due_date) from (select * from goal_data order by due_date limit 5) g), '[]'::jsonb),
  'neglected_goals', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'life_area_id', g.life_area_id, 'period_type', g.period_type, 'due_date', g.due_date, 'area_name', g.area_name, 'area_color', g.area_color) order by g.due_date) from goal_data g join public.goal_activity ga on ga.goal_id = g.id and ga.neglected), '[]'::jsonb),
  'wins', coalesce((select jsonb_agg(jsonb_build_object('id', wi.id, 'title', wi.title, 'life_area_id', wi.life_area_id, 'achieved_on', wi.achieved_on, 'area_name', wi.area_name, 'area_color', wi.area_color) order by wi.achieved_on desc, wi.created_at desc) from wins_data wi), '[]'::jsonb)
);
$$;
revoke all on function public.dashboard_overview(date) from public, anon;
grant execute on function public.dashboard_overview(date) to authenticated;
