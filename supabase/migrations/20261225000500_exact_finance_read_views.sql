-- Keep minor-unit integers exact when returned through PostgREST JSON.
create or replace view public.finance_transactions with (security_invoker=true) as
select t.id,t.workspace_id,t.account_id,t.category_id,t.kind,t.amount_minor::text as amount_minor,
  t.currency_code,t.occurred_on,t.note,t.transfer_to_account_id,t.created_at,
  a.name as account_name,c.name as category_name,d.name as transfer_to_account_name
from public.transactions t
join public.financial_accounts a on a.workspace_id=t.workspace_id and a.id=t.account_id
left join public.finance_categories c on c.workspace_id=t.workspace_id and c.id=t.category_id
left join public.financial_accounts d on d.workspace_id=t.workspace_id and d.id=t.transfer_to_account_id;
grant select on public.finance_transactions to authenticated;

create or replace view public.savings_goals_progress with (security_invoker=true) as
select s.id,s.workspace_id,s.name,s.target_minor::text as target_minor,s.currency_code,
  s.target_date,s.linked_account_id,coalesce(b.balance_minor,'0') as balance_minor,
  a.name as linked_account_name,s.created_at
from public.savings_goals s
left join public.account_balances b on b.workspace_id=s.workspace_id and b.account_id=s.linked_account_id
left join public.financial_accounts a on a.workspace_id=s.workspace_id and a.id=s.linked_account_id;
grant select on public.savings_goals_progress to authenticated;
