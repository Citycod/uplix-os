-- Preserve bigint minor units as decimal strings across the JSON API.
drop view public.account_balances;
create view public.account_balances with (security_invoker=true) as
select a.workspace_id,a.id as account_id,a.name,a.type,a.currency_code,
  (a.opening_balance_minor
    + coalesce(sum(case when t.kind='income' then t.amount_minor when t.kind='expense' then -t.amount_minor
      when t.kind='transfer' and t.account_id=a.id then -t.amount_minor else 0 end),0)
    + coalesce((select sum(x.amount_minor) from public.transactions x
      where x.workspace_id=a.workspace_id and x.transfer_to_account_id=a.id and x.kind='transfer'),0))::text as balance_minor
from public.financial_accounts a
left join public.transactions t on t.workspace_id=a.workspace_id and t.account_id=a.id
group by a.workspace_id,a.id,a.name,a.type,a.currency_code,a.opening_balance_minor;
grant select on public.account_balances to authenticated;

drop function public.monthly_summary(date);
create function public.monthly_summary(p_month date default null)
returns table (
  workspace_id uuid, month_start date, income_minor text, expense_minor text,
  net_minor text, savings_rate numeric, category_breakdown jsonb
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
      'kind',t.kind,'amount_minor',t.total::text) order by t.kind,c.name) as breakdown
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
  select totals.id,totals.start_day,totals.income::text,totals.expense::text,
    (totals.income-totals.expense)::text,
    case when totals.income=0 then null else (totals.income-totals.expense)::numeric/totals.income end,
    coalesce(categories.breakdown,'[]'::jsonb)
  from totals left join categories on categories.workspace_id=totals.id;
$$;
revoke all on function public.monthly_summary(date) from public,anon;
grant execute on function public.monthly_summary(date) to authenticated;
