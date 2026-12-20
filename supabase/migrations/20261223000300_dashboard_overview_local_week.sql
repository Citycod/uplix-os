-- Derive the dashboard week from the authenticated workspace timezone in the database.
create or replace function public.dashboard_overview()
returns jsonb language sql stable security invoker set search_path = '' as $$
select public.dashboard_overview(
  (now() at time zone w.timezone)::date
    - (extract(isodow from (now() at time zone w.timezone)::date)::integer - 1)
)
from public.workspace_members wm join public.workspaces w on w.id = wm.workspace_id
where wm.user_id = (select auth.uid())
order by wm.created_at limit 1;
$$;
revoke all on function public.dashboard_overview() from public, anon;
grant execute on function public.dashboard_overview() to authenticated;
