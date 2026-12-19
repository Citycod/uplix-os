-- M1: identity and tenancy
-- profiles, workspaces, workspace_members, life_areas + RLS + signup bootstrap

-- Shared updated_at trigger ---------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Tables ----------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  timezone text not null default 'Africa/Lagos',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  default_currency char(3) not null default 'NGN',
  timezone text not null default 'Africa/Lagos',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members (user_id);

create table public.life_areas (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  key text not null check (key in ('career', 'spiritual', 'finance', 'social', 'custom')),
  name text not null,
  color text not null default '#64748b',
  is_private boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);
-- one built-in area per key; any number of custom areas
create unique index life_areas_builtin_key_uq
  on public.life_areas (workspace_id, key) where key <> 'custom';

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();
create trigger workspace_members_updated_at before update on public.workspace_members
  for each row execute function public.set_updated_at();
create trigger life_areas_updated_at before update on public.life_areas
  for each row execute function public.set_updated_at();

-- Membership helper (used by every RLS policy) ------------------------------
create or replace function public.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_workspace_member(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;

-- RLS ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.life_areas enable row level security;

-- profiles: own row only
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- workspaces: members read; owner updates; created only by signup trigger
create policy workspaces_select on public.workspaces for select to authenticated
  using (public.is_workspace_member(id));
create policy workspaces_update on public.workspaces for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- workspace_members: read own memberships; managed only by server-side code later
create policy workspace_members_select on public.workspace_members for select to authenticated
  using (user_id = (select auth.uid()));

-- life_areas: full access for members of the workspace
create policy life_areas_select on public.life_areas for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy life_areas_insert on public.life_areas for insert to authenticated
  with check (public.is_workspace_member(workspace_id));
create policy life_areas_update on public.life_areas for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy life_areas_delete on public.life_areas for delete to authenticated
  using (public.is_workspace_member(workspace_id));

-- Signup bootstrap: profile + personal workspace + owner membership + 4 areas -----
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  );

  insert into public.workspaces (name, owner_id)
  values ('Personal', new.id)
  returning id into v_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace_id, new.id, 'owner');

  insert into public.life_areas (workspace_id, key, name, color, is_private, sort_order)
  values
    (v_workspace_id, 'career',    'Career',    '#3b82f6', false, 1),
    (v_workspace_id, 'spiritual', 'Spiritual', '#a855f7', true,  2),
    (v_workspace_id, 'finance',   'Finance',   '#22c55e', true,  3),
    (v_workspace_id, 'social',    'Social',    '#f59e0b', false, 4);

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
