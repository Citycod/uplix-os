-- M3: serialized Top 3 assignment and idempotent due-date carry-over.
create or replace function public.set_today_top3(p_task_id uuid, p_day date, p_pin boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_status text;
  v_due_date date;
  v_timezone text;
  v_count integer;
begin
  select t.workspace_id, t.status, t.due_date into v_workspace_id, v_status, v_due_date
  from public.tasks t where t.id = p_task_id;
  if not found then return 'not_found'; end if;
  if not public.is_workspace_member(v_workspace_id) then return 'forbidden'; end if;
  select w.timezone into v_timezone from public.workspaces w where w.id = v_workspace_id;
  if p_day <> (now() at time zone v_timezone)::date then return 'invalid_day'; end if;
  if p_pin and (v_status <> 'open' or v_due_date is distinct from p_day) then return 'not_today'; end if;

  perform pg_advisory_xact_lock(hashtext(v_workspace_id::text), 0);
  if p_pin then
    if exists (select 1 from public.tasks t where t.id = p_task_id and t.workspace_id = v_workspace_id and t.is_top3_for = p_day) then return 'ok'; end if;
    select count(*)::integer into v_count from public.tasks t
    where t.workspace_id = v_workspace_id and t.is_top3_for = p_day and t.status = 'open';
    if v_count >= 3 then return 'limit'; end if;
    update public.tasks set is_top3_for = p_day where id = p_task_id and workspace_id = v_workspace_id;
  else
    update public.tasks set is_top3_for = null where id = p_task_id and workspace_id = v_workspace_id and is_top3_for = p_day;
  end if;
  return 'ok';
end;
$$;
revoke all on function public.set_today_top3(uuid, date, boolean) from public, anon;
grant execute on function public.set_today_top3(uuid, date, boolean) to authenticated;

create or replace function public.roll_overdue_tasks(p_workspace_id uuid, p_today date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_timezone text;
begin
  if not public.is_workspace_member(p_workspace_id) then
    raise exception 'Workspace membership required' using errcode = '42501';
  end if;
  select w.timezone into v_timezone from public.workspaces w where w.id = p_workspace_id;
  if p_today <> (now() at time zone v_timezone)::date then
    raise exception 'Date must match the workspace timezone' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_workspace_id::text), 1);
  update public.tasks t
  set due_date = p_today, roll_count = t.roll_count + 1
  where t.workspace_id = p_workspace_id and t.status = 'open'
    and t.due_date < p_today and t.roll_count < 3;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.roll_overdue_tasks(uuid, date) from public, anon;
grant execute on function public.roll_overdue_tasks(uuid, date) to authenticated;
