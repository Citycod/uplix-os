-- pgTAP: M7 finance constraints, balances, summaries, audit, and workspace isolation.
begin;
select plan(41);

insert into auth.users (id,email) values
 ('17171717-1717-4171-8171-171717171717','finance-a@test.dev'),
 ('27272727-2727-4272-8272-272727272727','finance-b@test.dev');
create temp table finance_test_ids as
select (select id from public.workspaces where owner_id='17171717-1717-4171-8171-171717171717') a_workspace,
       (select id from public.workspaces where owner_id='27272727-2727-4272-8272-272727272727') b_workspace;
grant select on finance_test_ids to authenticated;

insert into public.financial_accounts(workspace_id,name,type,currency_code,opening_balance_minor)
select a_workspace,'Everyday','bank','NGN',10000 from finance_test_ids;
insert into public.financial_accounts(workspace_id,name,type,currency_code,opening_balance_minor)
select a_workspace,'Savings','savings','NGN',2000 from finance_test_ids;
insert into public.financial_accounts(workspace_id,name,type,currency_code,opening_balance_minor)
select a_workspace,'USD wallet','wallet','USD',100 from finance_test_ids;
insert into public.financial_accounts(workspace_id,name,type,currency_code)
select b_workspace,'B bank','bank','NGN' from finance_test_ids;
insert into public.financial_accounts(workspace_id,name,type,currency_code)
select b_workspace,'B USD','bank','USD' from finance_test_ids;

insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on,note)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
  (select id from public.finance_categories where workspace_id=a_workspace and name='Client work'),
  'income',500000,'NGN',date '2026-11-30','November income' from finance_test_ids;
insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
  (select id from public.finance_categories where workspace_id=a_workspace and name='Food'),
  'expense',100000,'NGN',date '2026-12-01' from finance_test_ids;
insert into public.transactions(workspace_id,account_id,kind,amount_minor,currency_code,occurred_on,transfer_to_account_id)
select a_workspace,
  (select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
  'transfer',250000,'NGN',date '2026-12-15',
  (select id from public.financial_accounts where name='Savings' and workspace_id=a_workspace)
from finance_test_ids;
insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on,note)
select b_workspace,(select id from public.financial_accounts where name='B bank' and workspace_id=b_workspace),
  (select id from public.finance_categories where workspace_id=b_workspace and name='Client work'),
  'income',900000,'NGN',date '2026-12-10','B private transaction' from finance_test_ids;
insert into public.savings_goals(workspace_id,name,target_minor,currency_code,target_date,linked_account_id)
select a_workspace,'Rainy day',1000000,'NGN',date '2027-06-01',
  (select id from public.financial_accounts where name='Savings' and workspace_id=a_workspace)
from finance_test_ids;
insert into public.savings_goals(workspace_id,name,target_minor,currency_code,linked_account_id)
select b_workspace,'B private goal',100000,'NGN',
  (select id from public.financial_accounts where name='B bank' and workspace_id=b_workspace)
from finance_test_ids;

select ok((select relrowsecurity from pg_class where oid='public.financial_accounts'::regclass),'accounts have RLS');
select ok((select relrowsecurity from pg_class where oid='public.finance_categories'::regclass),'categories have RLS');
select ok((select relrowsecurity from pg_class where oid='public.transactions'::regclass),'transactions have RLS');
select ok((select relrowsecurity from pg_class where oid='public.savings_goals'::regclass),'savings goals have RLS');
select ok((select relrowsecurity from pg_class where oid='public.audit_logs'::regclass),'audit logs have RLS');
select is((select count(*)::int from public.finance_categories where workspace_id=(select a_workspace from finance_test_ids)),11,
  'default income and expense categories are seeded');
select is((select count(*)::int from public.finance_categories where name='Salary' and kind='income'),2,
  'Salary is seeded as an income category in each workspace');
select throws_ok($$insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
(select id from public.finance_categories where workspace_id=a_workspace and name='Food'),'expense',0,'NGN',date '2026-12-02' from finance_test_ids$$,
  '23514',null,'zero amounts are rejected');
select throws_ok($$insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
(select id from public.finance_categories where workspace_id=a_workspace and name='Food'),'expense',-1,'NGN',date '2026-12-02' from finance_test_ids$$,
  '23514',null,'negative amounts are rejected');
select throws_ok($$insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
(select id from public.finance_categories where workspace_id=a_workspace and name='Food'),'expense',1,'USD',date '2026-12-02' from finance_test_ids$$,
  '23503',null,'transaction currency must match account currency');
select throws_ok($$insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
(select id from public.finance_categories where workspace_id=a_workspace and name='Food'),'income',1,'NGN',date '2026-12-02' from finance_test_ids$$,
  '23503',null,'income requires an income category');
select throws_ok($$insert into public.transactions(workspace_id,account_id,kind,amount_minor,currency_code,occurred_on,transfer_to_account_id)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
'transfer',1,'NGN',date '2026-12-02',(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace) from finance_test_ids$$,
  '23514',null,'transfer cannot target its source account');
select throws_ok($$insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on,transfer_to_account_id)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
(select id from public.finance_categories where workspace_id=a_workspace and name='Food'),
'transfer',1,'NGN',date '2026-12-02',(select id from public.financial_accounts where name='Savings' and workspace_id=a_workspace) from finance_test_ids$$,
  '23514',null,'transfer cannot have a category');
select throws_ok($$insert into public.transactions(workspace_id,account_id,kind,amount_minor,currency_code,occurred_on,transfer_to_account_id)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
'transfer',1,'NGN',date '2026-12-02',(select id from public.financial_accounts where name='USD wallet' and workspace_id=a_workspace) from finance_test_ids$$,
  '23503',null,'cross-currency transfer is rejected');
select throws_ok($$insert into public.transactions(workspace_id,account_id,kind,amount_minor,currency_code,occurred_on)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
'transfer',1,'NGN',date '2026-12-02' from finance_test_ids$$,
  '23514',null,'transfer destination is required');
select throws_ok($$insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on,transfer_to_account_id)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
(select id from public.finance_categories where workspace_id=a_workspace and name='Food'),'expense',1,'NGN',date '2026-12-02',
(select id from public.financial_accounts where name='Savings' and workspace_id=a_workspace) from finance_test_ids$$,
  '23514',null,'income and expense cannot have a transfer destination');
select throws_ok($$insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
(select id from public.finance_categories where workspace_id=b_workspace and name='Client work'),'income',1,'NGN',date '2026-12-02' from finance_test_ids$$,
  '23503',null,'cross-workspace category links are rejected');
select throws_ok($$insert into public.transactions(workspace_id,account_id,kind,amount_minor,currency_code,occurred_on,transfer_to_account_id)
select a_workspace,(select id from public.financial_accounts where name='Everyday' and workspace_id=a_workspace),
'transfer',1,'NGN',date '2026-12-02',(select id from public.financial_accounts where name='B bank' and workspace_id=b_workspace) from finance_test_ids$$,
  '23503',null,'cross-workspace transfer is rejected');

select is((select balance_minor from public.account_balances where name='Everyday'),'115000'::text,
  'source balance includes income, expense and transfer out');
select is((select balance_minor from public.account_balances where name='Savings'),'252000'::text,
  'destination balance includes transfer in');
select is((select income_minor from public.monthly_summary(date '2026-11-01') where workspace_id=(select a_workspace from finance_test_ids)),'500000'::text,
  'November summary includes income on the final calendar day');
select is((select expense_minor from public.monthly_summary(date '2026-12-01') where workspace_id=(select a_workspace from finance_test_ids)),'100000'::text,
  'December summary includes expense on the first calendar day');
select is((select net_minor from public.monthly_summary(date '2026-12-01') where workspace_id=(select a_workspace from finance_test_ids)),'-100000'::text,
  'monthly net excludes transfer outflow');
select is((select savings_rate from public.monthly_summary(date '2026-12-01') where workspace_id=(select a_workspace from finance_test_ids)),null::numeric,
  'savings rate is null when there is no income');
select is((select jsonb_array_length(category_breakdown) from public.monthly_summary(date '2026-12-01') where workspace_id=(select a_workspace from finance_test_ids)),1,
  'category breakdown includes only the requested month');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"17171717-1717-4171-8171-171717171717","role":"authenticated"}',true);
select is((select count(*)::int from public.monthly_summary(date '2026-12-01')),1,
  'monthly summaries include only the caller workspace');
select throws_ok($$insert into public.savings_goals(workspace_id,name,target_minor,currency_code,linked_account_id)
select a_workspace,'Foreign account goal',1000,'NGN',(select id from public.financial_accounts where name='B bank' and workspace_id=b_workspace) from finance_test_ids$$,
  '23503',null,'savings goals reject cross-workspace account links');
insert into public.transactions(workspace_id,account_id,category_id,kind,amount_minor,currency_code,occurred_on)
select a_workspace,(select id from public.financial_accounts where name='Savings' and workspace_id=a_workspace),
  (select id from public.finance_categories where workspace_id=a_workspace and name='Client work'),
  'income',50000,'NGN',date '2026-12-16' from finance_test_ids;
select is((select balance_minor from public.account_balances where name='Savings'),'302000'::text,
  'linked savings progress balance updates when the account changes');

select is((select count(*)::int from public.audit_logs where table_name='transactions'
  and row_id=(select id from public.transactions where note='November income') and action='insert'),1,
  'transaction insert is audited');
update public.transactions set note='Updated income' where note='November income';
select is((select count(*)::int from public.audit_logs where table_name='transactions'
  and row_id=(select id from public.transactions where note='Updated income') and action='update'),1,
  'transaction update is audited');
delete from public.transactions where note='Updated income';
select is((select count(*)::int from public.audit_logs where table_name='transactions'
  and old_data->>'note'='Updated income' and action='delete'),1,
  'transaction delete is audited');

select is((select count(*)::int from public.financial_accounts),3,'user reads only own accounts');
select is((select count(*)::int from public.transactions),3,'user reads own transactions');
select is((select count(*)::int from public.finance_transactions),3,'exact transaction view keeps workspace RLS');
select is((select count(*)::int from public.finance_categories),11,'user reads own categories including Salary');
select is((select count(*)::int from public.audit_logs where table_name='transactions'),6,'user reads own audit history');
select is((select count(*)::int from public.savings_goals),1,'user reads only own savings goals');
select is((select count(*)::int from public.savings_goals_progress),1,'savings progress view keeps workspace RLS');
select throws_ok($$insert into public.audit_logs(workspace_id,table_name,row_id,action,new_data)
select a_workspace,'transactions',gen_random_uuid(),'insert','{}'::jsonb from finance_test_ids$$,
  '42501',null,'client cannot insert audit rows');
select results_eq($$update public.audit_logs set action='delete' returning 1$$,$$select 1 where false$$,
  'client cannot update audit rows');
select results_eq($$delete from public.audit_logs returning 1$$,$$select 1 where false$$,
  'client cannot delete audit rows');

select * from finish();
rollback;
