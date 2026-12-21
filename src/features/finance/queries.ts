import { getCurrentWorkspace } from "@/features/identity/queries";
import { dateInTimezone } from "@/features/planning/date-logic";

const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
function addMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year ?? 2000,(monthNumber ?? 1)-1+delta,1)).toISOString().slice(0,7);
}
function selectedMonth(value: string | undefined, today: string): string {
  return value && monthPattern.test(value) ? value : today.slice(0,7);
}
function monthsUntil(targetDate: string | null, today: string): number {
  if (!targetDate) return 0;
  const [targetYear,targetMonth] = targetDate.split("-").map(Number);
  const [year,month] = today.split("-").map(Number);
  return Math.max(1,(targetYear ?? 0)*12+(targetMonth ?? 1)-(year ?? 0)*12-(month ?? 1)+1);
}

export async function getFinancePageData(options: {
  month?: string;
  accountId?: string;
  categoryId?: string;
  kind?: string;
} = {}) {
  const { client,workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(new Date(),workspace.timezone);
  const month = selectedMonth(options.month,today);
  const monthStart = `${month}-01`;
  let transactionsQuery = client.from("finance_transactions").select("id,account_id,category_id,kind,amount_minor,currency_code,occurred_on,note,transfer_to_account_id,account_name,category_name,transfer_to_account_name")
    .eq("workspace_id",workspace.id).gte("occurred_on",monthStart).lt("occurred_on",`${addMonth(month,1)}-01`)
    .order("occurred_on",{ascending:false}).order("created_at",{ascending:false}).limit(150);
  if (options.accountId) transactionsQuery = transactionsQuery.eq("account_id",options.accountId);
  if (options.categoryId) transactionsQuery = transactionsQuery.eq("category_id",options.categoryId);
  if (options.kind === "income" || options.kind === "expense" || options.kind === "transfer") transactionsQuery = transactionsQuery.eq("kind",options.kind);
  const [summaryResult,accountsResult,balancesResult,categoriesResult,transactionsResult,savingsResult] = await Promise.all([
    client.rpc("monthly_summary",{p_month:monthStart}),
    client.from("financial_accounts").select("id,name,type,currency_code,opening_balance_minor,archived_at")
      .eq("workspace_id",workspace.id).order("name"),
    client.from("account_balances").select("account_id,balance_minor").eq("workspace_id",workspace.id),
    client.from("finance_categories").select("id,name,kind,archived_at")
      .eq("workspace_id",workspace.id).order("kind").order("name"),
    transactionsQuery,
    client.from("savings_goals_progress").select("id,name,target_minor,currency_code,target_date,linked_account_id,balance_minor,linked_account_name")
      .eq("workspace_id",workspace.id).order("created_at",{ascending:false}),
  ]);
  if (summaryResult.error || accountsResult.error || balancesResult.error || categoriesResult.error || transactionsResult.error || savingsResult.error) {
    throw new Error("Finance data could not be loaded.");
  }
  const balancesById = new Map((balancesResult.data ?? []).filter((balance) => balance.account_id && balance.balance_minor !== null)
    .map((balance) => [balance.account_id,balance.balance_minor ?? "0"]));
  const accounts = (accountsResult.data ?? []).map((account) => ({...account,balance_minor:balancesById.get(account.id) ?? "0"}));
  const categories = categoriesResult.data ?? [];
  const transactions = (transactionsResult.data ?? []).flatMap((transaction) => {
    if (!transaction.id || !transaction.account_id || !transaction.kind || transaction.amount_minor === null
      || !transaction.currency_code || !transaction.occurred_on || !transaction.account_name) return [];
    return [{...transaction,id:transaction.id,account_id:transaction.account_id,kind:transaction.kind,
      amount_minor:transaction.amount_minor,currency_code:transaction.currency_code,
      occurred_on:transaction.occurred_on,account_name:transaction.account_name}];
  });
  const summary = summaryResult.data?.find((item) => item.workspace_id === workspace.id);
  const savingsGoals = (savingsResult.data ?? []).flatMap((goal) => {
    if (!goal.id || !goal.name || goal.target_minor === null || !goal.currency_code) return [];
    const balance = goal.balance_minor ?? "0";
    const balanceMinor = BigInt(String(balance));
    const targetMinor = BigInt(String(goal.target_minor));
    const remaining = targetMinor > balanceMinor ? targetMinor-balanceMinor : BigInt("0");
    const monthlyRequired = goal.target_date && remaining > BigInt("0")
      ? (remaining+BigInt(monthsUntil(goal.target_date,today))-BigInt("1"))/BigInt(monthsUntil(goal.target_date,today))
      : BigInt("0");
    const nonNegativeBalance = balanceMinor > BigInt("0") ? balanceMinor : BigInt("0");
    const progressPercent = targetMinor > BigInt("0")
      ? Number((nonNegativeBalance > targetMinor ? targetMinor : nonNegativeBalance)*BigInt("100")/targetMinor)
      : 0;
    return { ...goal,id:goal.id,name:goal.name,currency_code:goal.currency_code,target_date:goal.target_date,
      linked_account_id:goal.linked_account_id,balanceMinor:balance.toString(),targetMinor:targetMinor.toString(),
      monthlyRequired:monthlyRequired.toString(),progressPercent };
  });
  return {
    month,previousMonth:addMonth(month,-1),nextMonth:addMonth(month,1),today,defaultCurrency:workspace.default_currency,
    summary:summary ? {
      incomeMinor:String(summary.income_minor),expenseMinor:String(summary.expense_minor),
      netMinor:String(summary.net_minor),savingsRate:summary.savings_rate,
      categoryBreakdown:summary.category_breakdown,
    } : {incomeMinor:"0",expenseMinor:"0",netMinor:"0",savingsRate:null,categoryBreakdown:[]},
    accounts,categories,transactions,savingsGoals,
    filters:{accountId:options.accountId ?? "",categoryId:options.categoryId ?? "",kind:options.kind ?? ""},
  };
}

export async function getFinanceWeeklyStats(weekStart: string, weekEnd: string) {
  const {client,workspace} = await getCurrentWorkspace();
  const {data,error} = await client.from("finance_transactions")
    .select("kind,amount_minor")
    .eq("workspace_id",workspace.id).eq("currency_code",workspace.default_currency)
    .gte("occurred_on",weekStart).lt("occurred_on",weekEnd)
    .in("kind",["income","expense"]);
  if (error) throw new Error("Weekly finance totals could not be loaded.");
  const rows = data ?? [];
  const income = rows.filter((row) => row.kind === "income").reduce((sum,row) => sum+BigInt(String(row.amount_minor)),BigInt("0"));
  const expense = rows.filter((row) => row.kind === "expense").reduce((sum,row) => sum+BigInt(String(row.amount_minor)),BigInt("0"));
  return {incomeMinor:income.toString(),expenseMinor:expense.toString(),netMinor:(income-expense).toString(),transactions:rows.length,currencyCode:workspace.default_currency};
}
