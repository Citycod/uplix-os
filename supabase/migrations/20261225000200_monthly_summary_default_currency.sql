-- M7 follow-up: never combine amounts from different currencies in one total.
create or replace function public.monthly_summary(p_month date default null)
returns table (
  workspace_id uuid, month_start date, income_minor bigint, expense_minor bigint,
  net_minor bigint, savings_rate numeric, category_breakdown jsonb
) language sql stable security invoker set search_path = '' as $$
  with member_workspaces as (
    select w.id,w.default_currency,coalesce(date_trunc('month',p_month)::date,
      date_trunc('month',now() at time zone w.timezone)::date) as start_day
    from public.workspaces w where public.is_workspace_member(w.id)
  ), totals as (
    select m.id,m.start_day,
      coalesce(sum(t.amount_minor) filter(where t.kind='income'),0)::bigint as income,
      coalesce(sum(t.amount_minor) filter(where t.kind='expense'),0)::bigint as expense
    from member_workspaces m left join public.transactions t
      on t.workspace_id=m.id and t.currency_code=m.default_currency
      and t.occurred_on>=m.start_day and t.occurred_on<(m.start_day+interval '1 month')::date
      and t.kind in ('income','expense')
    group by m.id,m.start_day
  ), categories as (
    select t.workspace_id,jsonb_agg(jsonb_build_object('category_id',c.id,'category_name',c.name,
      'kind',t.kind,'amount_minor',t.total) order by t.kind,c.name) as breakdown
    from (
      select t.workspace_id,t.category_id,t.kind,sum(t.amount_minor)::bigint total
      from public.transactions t join member_workspaces m on m.id=t.workspace_id
      where t.currency_code=m.default_currency and t.kind in ('income','expense')
        and t.occurred_on>=m.start_day and t.occurred_on<(m.start_day+interval '1 month')::date
      group by t.workspace_id,t.category_id,t.kind
    ) t
    join public.finance_categories c on c.workspace_id=t.workspace_id and c.id=t.category_id
    group by t.workspace_id
  )
  select totals.id,totals.start_day,totals.income,totals.expense,totals.income-totals.expense,
    case when totals.income=0 then null else (totals.income-totals.expense)::numeric/totals.income end,
    coalesce(categories.breakdown,'[]'::jsonb)
  from totals left join categories on categories.workspace_id=totals.id;
$$;
