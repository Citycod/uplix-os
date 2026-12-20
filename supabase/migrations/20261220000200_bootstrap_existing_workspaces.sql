-- Backfill accounts created before the M1 auth bootstrap trigger was installed.
create or replace function public.bootstrap_existing_workspace(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_workspace_id uuid;
begin
  select coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1))
    into v_full_name
  from auth.users u where u.id = p_user_id;
  if not found then return; end if;

  insert into public.profiles (id, full_name) values (p_user_id, v_full_name)
  on conflict (id) do nothing;

  if exists (select 1 from public.workspace_members wm where wm.user_id = p_user_id) then return; end if;

  select w.id into v_workspace_id from public.workspaces w
  where w.owner_id = p_user_id order by w.created_at limit 1;
  if v_workspace_id is null then
    insert into public.workspaces (name, owner_id) values ('Personal', p_user_id)
    returning id into v_workspace_id;
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace_id, p_user_id, 'owner') on conflict (workspace_id, user_id) do nothing;

  insert into public.life_areas (workspace_id, key, name, color, is_private, sort_order)
  select v_workspace_id, area.key, area.name, area.color, area.is_private, area.sort_order
  from (values
    ('career', 'Career', '#3b82f6', false, 1),
    ('spiritual', 'Spiritual', '#a855f7', true, 2),
    ('finance', 'Finance', '#22c55e', true, 3),
    ('social', 'Social', '#f59e0b', false, 4)
  ) as area(key, name, color, is_private, sort_order)
  where not exists (
    select 1 from public.life_areas la
    where la.workspace_id = v_workspace_id and la.key = area.key
  );
end;
$$;

revoke all on function public.bootstrap_existing_workspace(uuid) from public, anon, authenticated;

do $$
declare
  v_user_id uuid;
begin
  for v_user_id in
    select u.id from auth.users u
    where not exists (select 1 from public.workspace_members wm where wm.user_id = u.id)
  loop
    perform public.bootstrap_existing_workspace(v_user_id);
  end loop;
end;
$$;
