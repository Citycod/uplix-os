# M7: Personal finance

**Goal:** know where money came from and went, and how close the savings goal is. Personal only. No business, invoices or budgets yet.
**Read first:** `AGENTS.md`, `docs/milestones/README.md`, PRD sections 3, 7 (finance rules) and 8.
**Branch from:** latest `main` (after M6 is merged).

## Migration (first, with RLS and pgTAP)
- `financial_accounts`: `name`, `type` (`cash` | `bank` | `wallet` | `savings`), `currency_code char(3)`, `opening_balance_minor bigint`, `archived_at`
- `finance_categories`: `name`, `kind` (`income` | `expense`), `archived_at`. Seed defaults for a Lagos freelancer: income (Client work, Other income), expense (Transport, Data and airtime, Food, Rent, Family support, Giving, Tools and subscriptions, Other)
- `transactions`: `account_id`, `category_id` nullable for transfers, `kind` (`income` | `expense` | `transfer`), `amount_minor bigint` **> 0**, `currency_code`, `occurred_on date`, `note`, `transfer_to_account_id` nullable
- `savings_goals`: `name`, `target_minor`, `currency_code`, `target_date`, `linked_account_id`
- `audit_logs`: `table_name`, `row_id`, `action`, `old_data jsonb`, `new_data jsonb`, `actor_id`; written by a trigger on `transactions` and `financial_accounts`. Clients can read their own workspace's logs and can never write or delete them
- View `account_balances`: opening + income - expense - transfers out + transfers in
- Function `monthly_summary(p_month date)`: `income_minor`, `expense_minor`, `net_minor`, `savings_rate` (net / income, null if no income), per category breakdown. **Transfers excluded.** Month boundaries use the workspace timezone

### Constraints (enforce in SQL, then test)
- Money is `bigint` minor units (kobo) everywhere. No floats in SQL, TypeScript or tests
- `transfer` requires `transfer_to_account_id` different from `account_id`, same currency in v1 (cross-currency rejected), and no category
- `income` and `expense` require a category of the same kind and no `transfer_to_account_id`
- Transaction currency must equal its account currency
- No invoice or payment columns in this milestone. v2 adds them in its own migration

## Build
- `src/lib/money.ts`: `parseMoneyToMinor("1,500.50")` and `formatMinor(minor, "NGN")` using integer math or string parsing. Reject more than 2 decimals, negatives and non-numbers. Exhaustive unit tests (0, 0.01, 1,000,000.99, bad input)
- **Finance** `/app/finance`: month switcher, summary cards (income, expense, net, savings rate), category breakdown, accounts with balances, transactions list (filter by account, category, kind), savings goal progress
- Quick-add Income, Expense and Transfer (two taps from anywhere); edit and delete with named confirmation
- Accounts and categories management; archive instead of delete when used
- Savings goal: target, date, linked account; progress = linked account balance / target; show required monthly amount to hit the date
- Dashboard: wire the **Money this month** tile (income, spend, savings progress); add finance stats (counts and totals) to the weekly review for the Finance area
- Flip `finance` in `src/lib/navigation.ts`

## Privacy rules
- Finance is private: no finance data in the service worker cache, no AI prompts, no snapshot fields except aggregate totals needed by the review
- Display amounts only on screens that need them; Today shows none

## Do not build
Budgets, multi-currency conversion, recurring transactions, bank sync, CSV import, invoices, business reporting, receipts or attachments.

## Acceptance
- [ ] pgTAP: RLS on all tables including `audit_logs`; every constraint above rejects bad data; transfers excluded from `monthly_summary`; balances correct on a fixed fixture; audit rows written for insert, update and delete; client cannot modify audit rows
- [ ] Unit tests prove `money.ts` never uses floating-point results (`0.1 + 0.2` style cases)
- [ ] Create two accounts, add income, expense and a transfer; balances and summary match a hand calculation
- [ ] Savings goal progress updates when the linked account changes
- [ ] A month crossing midnight in Lagos puts a 23:30 and 00:30 transaction in the right months
- [ ] Empty, loading and error states
- **Gate:** your monthly summary matches your own records

## Paste-ready prompt
> Read AGENTS.md, docs/milestones/README.md and docs/milestones/M7-personal-finance.md. Implement M7 only on branch `m7-personal-finance`, from latest `main`. Start with `src/lib/money.ts` plus tests, then the migration with constraints, audit trigger, views and pgTAP tests. Show me the SQL before UI. Money is integer minor units only.
