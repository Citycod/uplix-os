-- M7: private, workspace-scoped personal finance.
create table public.financial_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  type text not null check (type in ('cash','bank','wallet','savings')),
  currency_code char(3) not null check (currency_code ~ '^[A-Z]{3}$'),
  opening_balance_minor bigint not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id,id),
  unique (workspace_id,id,currency_code)
);
create index financial_accounts_workspace_idx on public.financial_accounts(workspace_id,archived_at,name);
create trigger financial_accounts_updated_at before update on public.financial_accounts
  for each row execute function public.set_updated_at();

create table public.finance_categories (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  kind text not null check (kind in ('income','expense')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id,id),
  unique (workspace_id,id,kind),
  unique (workspace_id,kind,name)
);
create trigger finance_categories_updated_at before update on public.finance_categories
  for each row execute function public.set_updated_at();

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  account_id uuid not null,
  category_id uuid,
  kind text not null check (kind in ('income','expense','transfer')),
  amount_minor bigint not null check (amount_minor > 0),
  currency_code char(3) not null check (currency_code ~ '^[A-Z]{3}$'),
  occurred_on date not null,
  note text check (note is null or length(note) <= 2000),
  transfer_to_account_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id,id),
  foreign key (workspace_id,account_id,currency_code)
    references public.financial_accounts(workspace_id,id,currency_code) on delete restrict,
  foreign key (workspace_id,transfer_to_account_id,currency_code)
    references public.financial_accounts(workspace_id,id,currency_code) on delete restrict,
  foreign key (workspace_id,category_id,kind)
    references public.finance_categories(workspace_id,id,kind) on delete restrict,
  check (
    (kind = 'transfer' and category_id is null and transfer_to_account_id is not null and transfer_to_account_id <> account_id)
    or (kind in ('income','expense') and category_id is not null and transfer_to_account_id is null)
  )
);
create index transactions_workspace_date_idx on public.transactions(workspace_id,occurred_on desc);
create index transactions_account_date_idx on public.transactions(workspace_id,account_id,occurred_on desc);
create trigger transactions_updated_at before update on public.transactions
  for each row execute function public.set_updated_at();

create table public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 160),
  target_minor bigint not null check (target_minor > 0),
  currency_code char(3) not null check (currency_code ~ '^[A-Z]{3}$'),
  target_date date,
  linked_account_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id,id),
  foreign key (workspace_id,linked_account_id,currency_code)
    references public.financial_accounts(workspace_id,id,currency_code) on delete restrict
);
create trigger savings_goals_updated_at before update on public.savings_goals
  for each row execute function public.set_updated_at();

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  table_name text not null check (table_name in ('transactions','financial_accounts')),
  row_id uuid not null,
  action text not null check (action in ('insert','update','delete')),
  old_data jsonb,
  new_data jsonb,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((action = 'insert' and old_data is null and new_data is not null)
      or (action = 'update' and old_data is not null and new_data is not null)
      or (action = 'delete' and old_data is not null and new_data is null))
);
create index audit_logs_workspace_created_idx on public.audit_logs(workspace_id,created_at desc);

-- Seed recommended categories for existing and new workspaces.
create or replace function public.seed_finance_categories(p_workspace_id uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.finance_categories(workspace_id,name,kind)
  select p_workspace_id, seed.name, seed.kind
  from (values
    ('Client work','income'),('Other income','income'),
    ('Transport','expense'),('Data and airtime','expense'),('Food','expense'),('Rent','expense'),
    ('Family support','expense'),('Giving','expense'),('Tools and subscriptions','expense'),('Other','expense')
  ) as seed(name,kind)
  on conflict (workspace_id,kind,name) do nothing;
$$;
revoke all on function public.seed_finance_categories(uuid) from public,anon,authenticated;
select public.seed_finance_categories(id) from public.workspaces;
create or replace function public.seed_finance_categories_for_workspace()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.seed_finance_categories(new.id);
  return new;
end;
$$;
create trigger workspaces_seed_finance_categories after insert on public.workspaces
  for each row execute function public.seed_finance_categories_for_workspace();

-- Category kind is a composite FK; archived categories cannot receive new entries.
create or replace function public.validate_finance_transaction_category()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.category_id is not null and exists (
    select 1 from public.finance_categories c
    where c.workspace_id=new.workspace_id and c.id=new.category_id and c.archived_at is not null
      and (tg_op = 'INSERT' or new.category_id is distinct from old.category_id)
  ) then
    raise exception 'Archived finance categories cannot be used for new transactions' using errcode='23514';
  end if;
  return new;
end;
$$;
create trigger transactions_validate_category before insert or update on public.transactions
  for each row execute function public.validate_finance_transaction_category();

-- Append-only audit entries are written by the trigger owner, never by clients.
create or replace function public.audit_finance_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_data jsonb;
  v_workspace_id uuid;
  v_row_id uuid;
begin
  if tg_op = 'DELETE' then v_data := to_jsonb(old); else v_data := to_jsonb(new); end if;
  v_workspace_id := (v_data->>'workspace_id')::uuid;
  v_row_id := (v_data->>'id')::uuid;
  insert into public.audit_logs(workspace_id,table_name,row_id,action,old_data,new_data,actor_id)
  values (v_workspace_id,tg_table_name,v_row_id,lower(tg_op),
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end,
    (select auth.uid()));
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;
create trigger financial_accounts_audit after insert or update or delete on public.financial_accounts
  for each row execute function public.audit_finance_change();
create trigger transactions_audit after insert or update or delete on public.transactions
  for each row execute function public.audit_finance_change();

-- RLS
alter table public.financial_accounts enable row level security;
alter table public.finance_categories enable row level security;
alter table public.transactions enable row level security;
alter table public.savings_goals enable row level security;
alter table public.audit_logs enable row level security;

create policy financial_accounts_select on public.financial_accounts for select to authenticated using (public.is_workspace_member(workspace_id));
create policy financial_accounts_insert on public.financial_accounts for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy financial_accounts_update on public.financial_accounts for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy financial_accounts_delete on public.financial_accounts for delete to authenticated using (public.is_workspace_member(workspace_id));
create policy finance_categories_select on public.finance_categories for select to authenticated using (public.is_workspace_member(workspace_id));
create policy finance_categories_insert on public.finance_categories for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy finance_categories_update on public.finance_categories for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy finance_categories_delete on public.finance_categories for delete to authenticated using (public.is_workspace_member(workspace_id));
create policy transactions_select on public.transactions for select to authenticated using (public.is_workspace_member(workspace_id));
create policy transactions_insert on public.transactions for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy transactions_update on public.transactions for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy transactions_delete on public.transactions for delete to authenticated using (public.is_workspace_member(workspace_id));
create policy savings_goals_select on public.savings_goals for select to authenticated using (public.is_workspace_member(workspace_id));
create policy savings_goals_insert on public.savings_goals for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy savings_goals_update on public.savings_goals for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy savings_goals_delete on public.savings_goals for delete to authenticated using (public.is_workspace_member(workspace_id));
create policy audit_logs_select on public.audit_logs for select to authenticated using (public.is_workspace_member(workspace_id));
create policy audit_logs_no_insert on public.audit_logs for insert to authenticated with check (false);
create policy audit_logs_no_update on public.audit_logs for update to authenticated using (false) with check (false);
create policy audit_logs_no_delete on public.audit_logs for delete to authenticated using (false);

-- Balances include income and expense plus transfers into and out of each account.
create or replace view public.account_balances with (security_invoker=true) as
select a.workspace_id,a.id as account_id,a.name,a.type,a.currency_code,
  a.opening_balance_minor
    + coalesce(sum(case when t.kind='income' then t.amount_minor when t.kind='expense' then -t.amount_minor
      when t.kind='transfer' and t.account_id=a.id then -t.amount_minor else 0 end),0)
    + coalesce((select sum(x.amount_minor) from public.transactions x
      where x.workspace_id=a.workspace_id and x.transfer_to_account_id=a.id and x.kind='transfer'),0) as balance_minor
from public.financial_accounts a
left join public.transactions t on t.workspace_id=a.workspace_id and t.account_id=a.id
group by a.workspace_id,a.id,a.name,a.type,a.currency_code,a.opening_balance_minor;

-- occurred_on is the workspace-local calendar day, so p_month is compared as a date.
create or replace function public.monthly_summary(p_month date default null)
returns table (
  workspace_id uuid, month_start date, income_minor bigint, expense_minor bigint,
  net_minor bigint, savings_rate numeric, category_breakdown jsonb
) language sql stable security invoker set search_path = '' as $$
  with member_workspaces as (
    select w.id,coalesce(date_trunc('month',p_month)::date,
      date_trunc('month',now() at time zone w.timezone)::date) as start_day
    from public.workspaces w where public.is_workspace_member(w.id)
  ), totals as (
    select m.id,m.start_day,
      coalesce(sum(t.amount_minor) filter(where t.kind='income'),0)::bigint as income,
      coalesce(sum(t.amount_minor) filter(where t.kind='expense'),0)::bigint as expense
    from member_workspaces m left join public.transactions t
      on t.workspace_id=m.id and t.occurred_on>=m.start_day and t.occurred_on<(m.start_day+interval '1 month')::date
      and t.kind in ('income','expense')
    group by m.id,m.start_day
  ), categories as (
    select t.workspace_id,jsonb_agg(jsonb_build_object('category_id',c.id,'category_name',c.name,
      'kind',t.kind,'amount_minor',t.total) order by t.kind,c.name) as breakdown
    from (select t.workspace_id,t.category_id,t.kind,sum(t.amount_minor)::bigint total
      from public.transactions t join member_workspaces m on m.id=t.workspace_id
      where t.kind in ('income','expense') and t.occurred_on>=m.start_day
        and t.occurred_on<(m.start_day+interval '1 month')::date
      group by t.workspace_id,t.category_id,t.kind) t
    join public.finance_categories c on c.workspace_id=t.workspace_id and c.id=t.category_id
    group by t.workspace_id
  )
  select totals.id,totals.start_day,totals.income,totals.expense,totals.income-totals.expense,
    case when totals.income=0 then null else (totals.income-totals.expense)::numeric/totals.income end,
    coalesce(categories.breakdown,'[]'::jsonb)
  from totals left join categories on categories.workspace_id=totals.id;
$$;
revoke all on function public.monthly_summary(date) from public,anon;
grant execute on function public.monthly_summary(date) to authenticated;
