-- A successful contact replaces any due date or snooze with the new rhythm timer.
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
  update public.people set next_followup_at = null, snoozed_until = null
    where workspace_id = v_workspace_id and id = p_person_id;
  return v_interaction_id;
end;
$$;
revoke all on function public.log_interaction(uuid, text, text, timestamptz) from public, anon;
grant execute on function public.log_interaction(uuid, text, text, timestamptz) to authenticated;
