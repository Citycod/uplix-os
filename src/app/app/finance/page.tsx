import Link from "next/link";
import {
  archiveFinanceAccount, archiveFinanceCategory, createFinanceAccount, createFinanceCategory,
  deleteFinanceAccount, restoreFinanceAccount, restoreFinanceCategory,
  deleteFinanceTransaction, saveFinanceTransaction, saveSavingsGoal,
} from "@/features/finance/actions";
import { getFinancePageData } from "@/features/finance/queries";
import { accountTypes, financeKinds, transactionKinds } from "@/features/finance/schemas";
import { formatMinor } from "@/lib/money";
import type { Json } from "@/lib/supabase/database.types";

type Search = Record<string,string | string[] | undefined>;
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
function amountInput(value: string | number): string {
  const minor = BigInt(String(value));
  const sign = minor < BigInt("0") ? "-" : "";
  const absolute = minor < BigInt("0") ? -minor : minor;
  return `${sign}${absolute/BigInt("100")}.${(absolute%BigInt("100")).toString().padStart(2,"0")}`;
}
function categoryRows(value: Json): {name:string;kind:string;amount:string}[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || Array.isArray(entry) || typeof entry !== "object") return [];
    const name = entry.category_name;
    const kind = entry.kind;
    const amount = entry.amount_minor;
    return typeof name === "string" && typeof kind === "string" && (typeof amount === "string" || typeof amount === "number")
      ? [{name,kind,amount:String(amount)}] : [];
  });
}
function accountOptionLabel(account: {name:string;type:string;currency_code:string}): string {
  const accountType = `${account.type[0]?.toUpperCase() ?? ""}${account.type.slice(1)}`;
  return `${account.name} · ${accountType} · ${account.currency_code}`;
}
const notices: Record<string,string> = {
  "invalid-account":"Check the account details and amount.",
  "invalid-category":"Add a name and choose a category type.",
  "invalid-transaction":"Check the transaction details and amount.",
  "invalid-transfer":"Transfers need two different active accounts in the same currency.",
  "account-required":"Choose an active account from your workspace.",
  "category-required":"Choose an active category that matches the transaction type.",
  "invalid-savings-goal":"Check the savings goal details.",
  "invalid-savings-account":"The linked account must be active and use the goal currency.",
  "invalid-delete":"Check the deletion confirmation.",
  "confirmation-mismatch":"The confirmation text did not match. Nothing was deleted.",
  "save-failed":"That change could not be saved. Refresh and try again.",
  "account-saved":"Account added.",
  "category-saved":"Category added.",
  "transaction-saved":"Transaction added.",
  "transaction-updated":"Transaction updated.",
  "transaction-deleted":"Transaction deleted.",
  "account-archived":"Account archived.",
  "account-restored":"Account restored.",
  "account-deleted":"Account deleted.",
  "account-delete-mismatch":"The account name did not match. Nothing was deleted.",
  "account-has-history":"This account has transactions or savings goals linked to it. Archive it to preserve that history.",
  "invalid-account-delete":"Enter the account name to confirm deletion.",
  "category-archived":"Category archived.",
  "category-restored":"Category restored.",
  "savings-saved":"Savings goal saved.",
};

export default async function FinancePage({searchParams}: PageProps<"/app/finance">) {
  const params = await searchParams as Search;
  const monthParam = first(params.month);
  const filters = {
    month:monthParam,
    accountId:first(params.account),
    categoryId:first(params.category),
    kind:first(params.kind),
  };
  let data: Awaited<ReturnType<typeof getFinancePageData>>;
  try { data = await getFinancePageData(filters); } catch {
    return <section className="list-state" role="alert"><h1>Finance unavailable</h1><p>Your finance data could not be loaded. Refresh to try again.</p></section>;
  }
  const activeAccounts = data.accounts.filter((account) => !account.archived_at);
  const activeCategories = data.categories.filter((category) => !category.archived_at);
  const noticeKey = first(params.notice);
  const notice = noticeKey ? notices[noticeKey] : undefined;
  const selectedCurrency = data.defaultCurrency;
  const categoriesSummary = categoryRows(data.summary.categoryBreakdown);
  const balancesByCurrency = data.accounts.reduce((totals,account) => {
    const balance = BigInt(String(account.balance_minor ?? "0"));
    totals.set(account.currency_code,(totals.get(account.currency_code) ?? BigInt("0"))+balance);
    return totals;
  },new Map<string,bigint>());
  const accountBalanceSummary = [...balancesByCurrency.entries()].sort(([left],[right]) => left.localeCompare(right));

  return <div className="page-wrap finance-page">
    <div className="page-heading"><div><p className="overline">MAKE MONEY VISIBLE</p><h1>Finance<span className="accent-period">.</span></h1><p className="page-subtitle">Track what came in, what went out, and what you are setting aside.</p></div></div>
    {notice && <p className="finance-notice" role="status">{notice}</p>}
    <section className="finance-summary">
      <div className="finance-summary-heading"><div><p className="overline">MONTHLY SUMMARY</p><h2>{new Date(`${data.month}-01T00:00:00.000Z`).toLocaleDateString("en-NG",{month:"long",year:"numeric",timeZone:"UTC"})}</h2></div><nav className="finance-month-nav" aria-label="Finance month"><Link href={`/app/finance?month=${data.previousMonth}`} aria-label="Previous month">Previous</Link>{data.month !== data.today.slice(0,7) && <Link href={`/app/finance?month=${data.nextMonth}`} aria-label="Next month">Next</Link>}</nav></div>
      <div className="finance-summary-cards">
        <article><span>Income</span><strong>{formatMinor(data.summary.incomeMinor,selectedCurrency)}</strong></article>
        <article><span>Expenses</span><strong>{formatMinor(data.summary.expenseMinor,selectedCurrency)}</strong></article>
        <article><span>Net</span><strong>{formatMinor(data.summary.netMinor,selectedCurrency)}</strong></article>
        <article><span>Savings rate</span><strong>{data.summary.savingsRate === null ? "—" : `${(data.summary.savingsRate*100).toFixed(1)}%`}</strong></article>
        <article className="finance-account-balance-summary"><span>Account balances</span>
          {accountBalanceSummary.length ? <ul>{accountBalanceSummary.map(([currency,balance]) =>
            <li key={currency}><small>{currency}</small><strong>{formatMinor(balance,currency)}</strong></li>)}</ul>
            : <strong>No accounts yet</strong>}
          <small>Across {data.accounts.length} tracked {data.accounts.length === 1 ? "account" : "accounts"}</small>
        </article>
      </div>
      <p className="finance-summary-note">Income, expenses and net show activity in {selectedCurrency} for this month. Account balances include each account’s opening balance and transactions, grouped by currency.</p>
      <div className="finance-breakdown"><h3>Category breakdown</h3>{categoriesSummary.length ? <ul>{categoriesSummary.map((row) => <li key={`${row.kind}:${row.name}`}><span>{row.name} · {row.kind}</span><strong>{formatMinor(row.amount,selectedCurrency)}</strong></li>)}</ul> : <p className="muted-copy">No income or expense categories have activity this month.</p>}</div>
    </section>

    <div className="finance-layout">
      <section className="finance-panel finance-entry-panel" id="quick-add">
        <p className="overline">QUICK ADD</p><h2>Record money movement</h2><p className="muted-copy">Transfers move money between accounts without changing monthly income or expenses.</p>
        {activeAccounts.length ? <form className="finance-form" action={saveFinanceTransaction}>
          <input type="hidden" name="month" value={data.month} />
          <div className="finance-form-grid">
            <div className="field"><label htmlFor="finance-kind">Type</label><select id="finance-kind" name="kind" defaultValue={transactionKinds.includes(filters.kind as typeof transactionKinds[number]) ? filters.kind : "expense"}>{transactionKinds.map((kind) => <option key={kind} value={kind}>{kind[0]?.toUpperCase()}{kind.slice(1)}</option>)}</select></div>
            <div className="field"><label htmlFor="finance-amount">Amount</label><input id="finance-amount" name="amount" inputMode="decimal" placeholder="0.00" required /></div>
            <div className="field"><label htmlFor="finance-account">Account</label><select id="finance-account" name="accountId" required>{activeAccounts.map((account) => <option key={account.id} value={account.id}>{accountOptionLabel(account)}</option>)}</select></div>
            <div className="field"><label htmlFor="finance-category">Category (income or expense)</label><select id="finance-category" name="categoryId" defaultValue=""><option value="">Choose category</option>{activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name} · {category.kind}</option>)}</select></div>
            <div className="field"><label htmlFor="finance-transfer-destination">Transfer destination</label><select id="finance-transfer-destination" name="transferToAccountId" defaultValue=""><option value="">Choose destination account</option>{activeAccounts.map((account) => <option key={account.id} value={account.id}>{accountOptionLabel(account)}</option>)}</select></div>
            <div className="field"><label htmlFor="finance-date">Date</label><input id="finance-date" name="occurredOn" type="date" defaultValue={data.today} required /></div>
          </div>
          <div className="field"><label htmlFor="finance-note">Note <span className="field-hint">Optional</span></label><input id="finance-note" name="note" maxLength={2000} /></div>
          <button className="secondary-button" type="submit">Add transaction</button>
        </form> : <div className="finance-empty"><strong>Add an account first</strong><p>Each income, expense, and transfer belongs to an account.</p></div>}
      </section>

      <section className="finance-panel">
        <p className="overline">YOUR ACCOUNTS</p><h2>Balances</h2>
        {data.accounts.length ? <ul className="finance-account-list">{data.accounts.map((account) => <li key={account.id} className={account.archived_at ? "is-archived" : ""}>
          <div><strong>{account.name}</strong><span>{account.type} · {account.archived_at ? "Archived" : "Active"}</span></div>
          <b>{formatMinor(String(account.balance_minor),account.currency_code)}</b>
          {account.archived_at ? <form action={restoreFinanceAccount}><input type="hidden" name="id" value={account.id} /><input type="hidden" name="month" value={data.month} /><button className="text-button" type="submit" aria-label={`Restore ${account.name}`}>Restore</button></form> : <form action={archiveFinanceAccount}><input type="hidden" name="id" value={account.id} /><input type="hidden" name="month" value={data.month} /><button className="text-button" type="submit" aria-label={`Archive ${account.name}`}>Archive</button></form>}
          <details className="finance-disclosure"><summary>Delete</summary><form className="finance-delete-form" action={deleteFinanceAccount}><input type="hidden" name="id" value={account.id} /><input type="hidden" name="month" value={data.month} /><p>Delete this account only if it has no transactions or savings goals. Type <strong>{account.name}</strong> to confirm.</p><label htmlFor={`delete-account-${account.id}`}>Account name</label><input id={`delete-account-${account.id}`} name="confirmationName" required /><button className="danger-button" type="submit">Delete account</button></form></details>
        </li>)}</ul> : <div className="finance-empty"><strong>No accounts yet</strong><p>Add cash, bank, wallet, or savings accounts to start tracking.</p></div>}
        <details className="finance-disclosure"><summary>Add an account</summary><form className="finance-form" action={createFinanceAccount}>
          <input type="hidden" name="month" value={data.month} />
          <div className="field"><label htmlFor="new-account-name">Account name</label><input id="new-account-name" name="name" maxLength={120} required /></div>
          <div className="finance-form-grid"><div className="field"><label htmlFor="new-account-type">Type</label><select id="new-account-type" name="type">{accountTypes.map((type) => <option value={type} key={type}>{type[0]?.toUpperCase()}{type.slice(1)}</option>)}</select></div><div className="field"><label htmlFor="new-account-currency">Currency</label><input id="new-account-currency" name="currencyCode" defaultValue="NGN" maxLength={3} required /></div></div>
          <div className="field"><label htmlFor="new-account-opening">Opening balance</label><input id="new-account-opening" name="openingBalance" inputMode="decimal" defaultValue="0" required /></div>
          <button className="secondary-button" type="submit">Add account</button>
        </form></details>
      </section>
    </div>

    <section className="finance-panel finance-savings-panel"><div className="finance-section-heading"><div><p className="overline">PUT SOME ASIDE</p><h2>Savings goals</h2></div><details className="finance-disclosure"><summary>New savings goal</summary><SavingsGoalForm accounts={activeAccounts} month={data.month} currency={selectedCurrency} /></details></div>
      {data.savingsGoals.length ? <ul className="finance-savings-list">{data.savingsGoals.map((goal) => <li key={goal.id}>
        <div className="finance-savings-title"><div><strong>{goal.name}</strong><small>{goal.target_date ? `Target date ${goal.target_date}` : "No target date"}{goal.linked_account_id ? ` · ${data.accounts.find((account) => account.id === goal.linked_account_id)?.name ?? "Linked account"}` : " · No linked account"}</small></div><b>{formatMinor(goal.balanceMinor,goal.currency_code)} / {formatMinor(goal.targetMinor,goal.currency_code)}</b></div>
        <div className="finance-progress" role="progressbar" aria-label={`${goal.name} savings progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={goal.progressPercent}><span style={{width:`${goal.progressPercent}%`}} /></div>
        <p className="finance-savings-required">{goal.monthlyRequired === "0" ? "Target met or no target date set." : `Set aside about ${formatMinor(goal.monthlyRequired,goal.currency_code)} each month to reach the target.`}</p>
        <details className="finance-disclosure"><summary>Edit savings goal</summary><SavingsGoalForm goal={goal} accounts={activeAccounts} month={data.month} currency={goal.currency_code} /></details>
      </li>)}</ul> : <div className="finance-empty"><strong>No savings goals yet</strong><p>Connect a goal to an account to see live progress.</p></div>}
    </section>

    <section className="finance-panel finance-transactions-panel">
      <div className="finance-section-heading"><div><p className="overline">THE DETAILS</p><h2>Transactions</h2></div><span className="muted-copy">{data.transactions.length} shown</span></div>
      <form className="finance-filters" action="/app/finance" method="get">
        <input type="hidden" name="month" value={data.month} />
        <div className="field"><label htmlFor="filter-account">Account</label><select id="filter-account" name="account" defaultValue={data.filters.accountId}><option value="">All accounts</option>{data.accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></div>
        <div className="field"><label htmlFor="filter-category">Category</label><select id="filter-category" name="category" defaultValue={data.filters.categoryId}><option value="">All categories</option>{data.categories.map((category) => <option key={category.id} value={category.id}>{category.name} · {category.kind}</option>)}</select></div>
        <div className="field"><label htmlFor="filter-kind">Type</label><select id="filter-kind" name="kind" defaultValue={data.filters.kind}><option value="">All types</option>{transactionKinds.map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></div>
        <button className="secondary-button" type="submit">Filter transactions</button>
      </form>
      {data.transactions.length ? <ul className="finance-transaction-list">{data.transactions.map((transaction) => {
        const label = transaction.note?.trim() || `${transaction.kind} on ${transaction.occurred_on}`;
        return <li key={transaction.id}>
          <div className="finance-transaction-main"><strong>{transaction.note || transaction.category_name || (transaction.kind === "transfer" ? "Account transfer" : transaction.kind)}</strong><small>{transaction.occurred_on} · {transaction.account_name}{transaction.category_name ? ` · ${transaction.category_name}` : ""}{transaction.transfer_to_account_name ? ` → ${transaction.transfer_to_account_name}` : ""}</small></div>
          <b className={transaction.kind === "expense" ? "is-expense" : transaction.kind === "income" ? "is-income" : ""}>{transaction.kind === "expense" ? "−" : transaction.kind === "income" ? "+" : ""}{formatMinor(String(transaction.amount_minor),transaction.currency_code)}</b>
          <details className="finance-disclosure"><summary>Edit</summary><TransactionForm transaction={transaction} accounts={activeAccounts} categories={activeCategories} month={data.month} /></details>
          <details className="finance-disclosure"><summary>Delete</summary><form className="finance-delete-form" action={deleteFinanceTransaction}><input type="hidden" name="transactionId" value={transaction.id} /><input type="hidden" name="month" value={data.month} /><p>Type <strong>{label}</strong> to confirm deletion.</p><label htmlFor={`delete-transaction-${transaction.id}`}>Confirmation text</label><input id={`delete-transaction-${transaction.id}`} name="confirmationName" required /><button className="danger-button" type="submit">Delete transaction</button></form></details>
        </li>;
      })}</ul> : <div className="finance-empty"><strong>No transactions for this month</strong><p>Record an income, expense, or transfer above. Transfers do not count as income or expenses.</p></div>}
    </section>

    <section className="finance-panel finance-category-panel"><div className="finance-section-heading"><div><p className="overline">YOUR LABELS</p><h2>Categories</h2></div><details className="finance-disclosure"><summary>Add category</summary><form className="finance-form" action={createFinanceCategory}><input type="hidden" name="month" value={data.month} /><div className="field"><label htmlFor="new-category-name">Category name</label><input id="new-category-name" name="name" required maxLength={100} /></div><div className="field"><label htmlFor="new-category-kind">Category type</label><select id="new-category-kind" name="kind">{financeKinds.map((kind) => <option value={kind} key={kind}>{kind}</option>)}</select></div><button className="secondary-button" type="submit">Add category</button></form></details></div>
      <ul className="finance-category-list">{data.categories.map((category) => <li key={category.id}><span>{category.name}</span><small>{category.kind}{category.archived_at ? " · archived" : ""}</small>{category.archived_at ? <form action={restoreFinanceCategory}><input type="hidden" name="id" value={category.id} /><input type="hidden" name="month" value={data.month} /><button className="text-button" type="submit" aria-label={`Restore ${category.name}`}>Restore</button></form> : <form action={archiveFinanceCategory}><input type="hidden" name="id" value={category.id} /><input type="hidden" name="month" value={data.month} /><button className="text-button" type="submit" aria-label={`Archive ${category.name}`}>Archive</button></form>}</li>)}</ul>
    </section>
  </div>;
}

function SavingsGoalForm({goal,accounts,month,currency}: {
  goal?: {id:string;name:string;targetMinor:string;currency_code:string;target_date:string|null;linked_account_id:string|null};
  accounts: {id:string;name:string;type:string;currency_code:string}[];
  month:string;
  currency:string;
}) {
  const currencies = [...new Set([currency,...accounts.map((account) => account.currency_code)])];
  return <form className="finance-form" action={saveSavingsGoal}>
    <input type="hidden" name="month" value={month} />{goal && <input type="hidden" name="goalId" value={goal.id} />}
    <div className="field"><label htmlFor={`savings-name-${goal?.id ?? "new"}`}>Savings goal</label><input id={`savings-name-${goal?.id ?? "new"}`} name="name" defaultValue={goal?.name} required maxLength={160} /></div>
    <div className="finance-form-grid"><div className="field"><label htmlFor={`savings-target-${goal?.id ?? "new"}`}>Target amount</label><input id={`savings-target-${goal?.id ?? "new"}`} name="target" inputMode="decimal" defaultValue={goal ? amountInput(goal.targetMinor) : ""} required /></div><div className="field"><label htmlFor={`savings-currency-${goal?.id ?? "new"}`}>Currency</label><select id={`savings-currency-${goal?.id ?? "new"}`} name="currencyCode" defaultValue={goal?.currency_code ?? currency}>{currencies.map((code) => <option key={code}>{code}</option>)}</select></div></div>
    <div className="finance-form-grid"><div className="field"><label htmlFor={`savings-date-${goal?.id ?? "new"}`}>Target date</label><input id={`savings-date-${goal?.id ?? "new"}`} name="targetDate" type="date" defaultValue={goal?.target_date ?? ""} /></div><div className="field"><label htmlFor={`savings-account-${goal?.id ?? "new"}`}>Linked account</label><select id={`savings-account-${goal?.id ?? "new"}`} name="linkedAccountId" defaultValue={goal?.linked_account_id ?? ""}><option value="">No linked account</option>{accounts.map((account) => <option key={account.id} value={account.id}>{accountOptionLabel(account)}</option>)}</select></div></div>
    <button className="secondary-button" type="submit">{goal ? "Save savings goal" : "Add savings goal"}</button>
  </form>;
}

function TransactionForm({transaction,accounts,categories,month}: {
  transaction?: {id:string;kind:string;amount_minor:number | string;currency_code:string;account_id:string;category_id:string | null;transfer_to_account_id:string | null;occurred_on:string;note:string | null};
  accounts: {id:string;name:string;type:string;currency_code:string}[];
  categories: {id:string;name:string;kind:string}[];
  month:string;
}) {
  return <form className="finance-form" action={saveFinanceTransaction}>
    <input type="hidden" name="month" value={month} />{transaction && <input type="hidden" name="transactionId" value={transaction.id} />}
    <div className="finance-form-grid"><div className="field"><label htmlFor={`edit-kind-${transaction?.id ?? "new"}`}>Transaction type</label><select id={`edit-kind-${transaction?.id ?? "new"}`} name="kind" defaultValue={transaction?.kind ?? "expense"}>{transactionKinds.map((kind) => <option value={kind} key={kind}>{kind}</option>)}</select></div><div className="field"><label htmlFor={`edit-amount-${transaction?.id ?? "new"}`}>Amount</label><input id={`edit-amount-${transaction?.id ?? "new"}`} name="amount" inputMode="decimal" defaultValue={transaction ? amountInput(transaction.amount_minor) : ""} required /></div></div>
    <div className="finance-form-grid"><div className="field"><label htmlFor={`edit-account-${transaction?.id ?? "new"}`}>Account</label><select id={`edit-account-${transaction?.id ?? "new"}`} name="accountId" defaultValue={transaction?.account_id ?? ""} required>{accounts.map((account) => <option key={account.id} value={account.id}>{accountOptionLabel(account)}</option>)}</select></div><div className="field"><label htmlFor={`edit-category-${transaction?.id ?? "new"}`}>Category</label><select id={`edit-category-${transaction?.id ?? "new"}`} name="categoryId" defaultValue={transaction?.category_id ?? ""}><option value="">No category (transfer)</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name} · {category.kind}</option>)}</select></div></div>
    <div className="finance-form-grid"><div className="field"><label htmlFor={`edit-destination-${transaction?.id ?? "new"}`}>Transfer destination</label><select id={`edit-destination-${transaction?.id ?? "new"}`} name="transferToAccountId" defaultValue={transaction?.transfer_to_account_id ?? ""}><option value="">No destination</option>{accounts.map((account) => <option key={account.id} value={account.id}>{accountOptionLabel(account)}</option>)}</select></div><div className="field"><label htmlFor={`edit-date-${transaction?.id ?? "new"}`}>Date</label><input id={`edit-date-${transaction?.id ?? "new"}`} name="occurredOn" type="date" defaultValue={transaction?.occurred_on ?? ""} required /></div></div>
    <div className="field"><label htmlFor={`edit-note-${transaction?.id ?? "new"}`}>Note</label><input id={`edit-note-${transaction?.id ?? "new"}`} name="note" defaultValue={transaction?.note ?? ""} maxLength={2000} /></div>
    <button className="secondary-button" type="submit">{transaction ? "Save transaction" : "Add transaction"}</button>
  </form>;
}
