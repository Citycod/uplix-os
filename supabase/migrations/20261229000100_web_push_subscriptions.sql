-- Store per-device push endpoints. Payloads intentionally contain no personal data.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null,
  endpoint text not null check (length(endpoint) between 1 and 2048),
  p256dh text not null check (length(p256dh) between 1 and 256),
  auth text not null check (length(auth) between 1 and 128),
  last_daily_reminder_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id,id),
  unique (workspace_id,user_id,endpoint),
  foreign key (workspace_id,user_id) references public.workspace_members(workspace_id,user_id) on delete cascade
);
create index push_subscriptions_workspace_idx on public.push_subscriptions(workspace_id,user_id);
create trigger push_subscriptions_updated_at before update on public.push_subscriptions
  for each row execute function public.set_updated_at();

alter table public.push_subscriptions enable row level security;
create policy push_subscriptions_select on public.push_subscriptions for select to authenticated
  using (public.is_workspace_member(workspace_id) and user_id=(select auth.uid()));
create policy push_subscriptions_insert on public.push_subscriptions for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and user_id=(select auth.uid()));
create policy push_subscriptions_update on public.push_subscriptions for update to authenticated
  using (public.is_workspace_member(workspace_id) and user_id=(select auth.uid()))
  with check (public.is_workspace_member(workspace_id) and user_id=(select auth.uid()));
create policy push_subscriptions_delete on public.push_subscriptions for delete to authenticated
  using (public.is_workspace_member(workspace_id) and user_id=(select auth.uid()));
