"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/identity/queries";
import { parseMoneyToMinor } from "@/lib/money";
import {
  archiveIdSchema, deleteTransactionSchema, financeAccountSchema, financeCategorySchema,
  deleteFinanceAccountSchema, financeTransactionSchema, savingsGoalSchema,
} from "./schemas";

function value(formData: FormData,key: string): string {
  const entry = formData.get(key);
  return typeof entry === "string" ? entry : "";
}
function refreshFinance() {
  revalidatePath("/app/finance");
  revalidatePath("/app/dashboard");
  revalidatePath("/app/review");
}
function backToFinance(notice: string,month: string): never {
  const query = new URLSearchParams({notice});
  if (/^\\d{4}-(0[1-9]|1[0-2])$/.test(month)) query.set("month",month);
  redirect(`/app/finance?${query.toString()}`);
}

export async function createFinanceAccount(formData: FormData): Promise<void> {
  const parsed = financeAccountSchema.safeParse({
    name:value(formData,"name"),type:value(formData,"type"),
    currencyCode:value(formData,"currencyCode"),openingBalance:value(formData,"openingBalance"),
  });
  if (!parsed.success) backToFinance("invalid-account",value(formData,"month"));
  const {client,workspace} = await getCurrentWorkspace();
  const openingBalance = parseMoneyToMinor(parsed.data.openingBalance);
  const {error} = await client.from("financial_accounts").insert({
    workspace_id:workspace.id,name:parsed.data.name,type:parsed.data.type,
    currency_code:parsed.data.currencyCode,opening_balance_minor:openingBalance.toString(),
  });
  if (error) backToFinance("save-failed",value(formData,"month"));
  refreshFinance();
  backToFinance("account-saved",value(formData,"month"));
}

export async function createFinanceCategory(formData: FormData): Promise<void> {
  const parsed = financeCategorySchema.safeParse({name:value(formData,"name"),kind:value(formData,"kind")});
  if (!parsed.success) backToFinance("invalid-category",value(formData,"month"));
  const {client,workspace} = await getCurrentWorkspace();
  const {error} = await client.from("finance_categories").insert({
    workspace_id:workspace.id,name:parsed.data.name,kind:parsed.data.kind,
  });
  if (error) backToFinance("save-failed",value(formData,"month"));
  refreshFinance();
  backToFinance("category-saved",value(formData,"month"));
}

export async function archiveFinanceAccount(formData: FormData): Promise<void> {
  const parsed = archiveIdSchema.safeParse({id:value(formData,"id")});
  if (!parsed.success) backToFinance("save-failed",value(formData,"month"));
  const {client,workspace} = await getCurrentWorkspace();
  const {data,error} = await client.from("financial_accounts")
    .update({archived_at:new Date().toISOString()})
    .eq("workspace_id",workspace.id).eq("id",parsed.data.id).is("archived_at",null).select("id").maybeSingle();
  if (error || !data) backToFinance("save-failed",value(formData,"month"));
  refreshFinance();
  backToFinance("account-archived",value(formData,"month"));
}

export async function restoreFinanceAccount(formData: FormData): Promise<void> {
  const parsed = archiveIdSchema.safeParse({id:value(formData,"id")});
  if (!parsed.success) backToFinance("save-failed",value(formData,"month"));
  const {client,workspace} = await getCurrentWorkspace();
  const {data,error} = await client.from("financial_accounts").update({archived_at:null})
    .eq("workspace_id",workspace.id).eq("id",parsed.data.id).not("archived_at","is",null).select("id").maybeSingle();
  if (error || !data) backToFinance("save-failed",value(formData,"month"));
  refreshFinance();
  backToFinance("account-restored",value(formData,"month"));
}

export async function deleteFinanceAccount(formData: FormData): Promise<void> {
  const parsed = deleteFinanceAccountSchema.safeParse({id:value(formData,"id"),confirmationName:value(formData,"confirmationName")});
  const month = value(formData,"month");
  if (!parsed.success) backToFinance("invalid-account-delete",month);
  const {client,workspace} = await getCurrentWorkspace();
  const {data:account,error:accountError} = await client.from("financial_accounts")
    .select("id,name").eq("workspace_id",workspace.id).eq("id",parsed.data.id).maybeSingle();
  if (accountError || !account) backToFinance("save-failed",month);
  if (parsed.data.confirmationName !== account.name) backToFinance("account-delete-mismatch",month);
  const [transactions,transfers,savings] = await Promise.all([
    client.from("transactions").select("id").eq("workspace_id",workspace.id).eq("account_id",account.id).limit(1),
    client.from("transactions").select("id").eq("workspace_id",workspace.id).eq("transfer_to_account_id",account.id).limit(1),
    client.from("savings_goals").select("id").eq("workspace_id",workspace.id).eq("linked_account_id",account.id).limit(1),
  ]);
  if (transactions.error || transfers.error || savings.error) backToFinance("save-failed",month);
  if (transactions.data?.length || transfers.data?.length || savings.data?.length) backToFinance("account-has-history",month);
  const {error} = await client.from("financial_accounts").delete().eq("workspace_id",workspace.id).eq("id",account.id);
  if (error) backToFinance("save-failed",month);
  refreshFinance();
  backToFinance("account-deleted",month);
}

export async function archiveFinanceCategory(formData: FormData): Promise<void> {
  const parsed = archiveIdSchema.safeParse({id:value(formData,"id")});
  if (!parsed.success) backToFinance("save-failed",value(formData,"month"));
  const {client,workspace} = await getCurrentWorkspace();
  const {data,error} = await client.from("finance_categories")
    .update({archived_at:new Date().toISOString()})
    .eq("workspace_id",workspace.id).eq("id",parsed.data.id).is("archived_at",null).select("id").maybeSingle();
  if (error || !data) backToFinance("save-failed",value(formData,"month"));
  refreshFinance();
  backToFinance("category-archived",value(formData,"month"));
}

export async function restoreFinanceCategory(formData: FormData): Promise<void> {
  const parsed = archiveIdSchema.safeParse({id:value(formData,"id")});
  if (!parsed.success) backToFinance("save-failed",value(formData,"month"));
  const {client,workspace} = await getCurrentWorkspace();
  const {data,error} = await client.from("finance_categories").update({archived_at:null})
    .eq("workspace_id",workspace.id).eq("id",parsed.data.id).not("archived_at","is",null).select("id").maybeSingle();
  if (error || !data) backToFinance("save-failed",value(formData,"month"));
  refreshFinance();
  backToFinance("category-restored",value(formData,"month"));
}

export async function saveFinanceTransaction(formData: FormData): Promise<void> {
  const parsed = financeTransactionSchema.safeParse({
    transactionId:value(formData,"transactionId") || undefined,
    kind:value(formData,"kind"),amount:value(formData,"amount"),accountId:value(formData,"accountId"),
    categoryId:value(formData,"categoryId") || undefined,
    transferToAccountId:value(formData,"transferToAccountId") || undefined,
    occurredOn:value(formData,"occurredOn"),note:value(formData,"note"),
  });
  const month = value(formData,"month");
  if (!parsed.success) backToFinance("invalid-transaction",month);
  const {client,workspace} = await getCurrentWorkspace();
  const {data:account,error:accountError} = await client.from("financial_accounts")
    .select("id,currency_code").eq("workspace_id",workspace.id).eq("id",parsed.data.accountId).is("archived_at",null).maybeSingle();
  if (accountError || !account) backToFinance("account-required",month);
  const amount = parseMoneyToMinor(parsed.data.amount);
  let categoryId: string | null = null;
  let transferToAccountId: string | null = null;
  if (parsed.data.kind === "transfer") {
    const {data:destination,error:destinationError} = await client.from("financial_accounts")
      .select("id,currency_code").eq("workspace_id",workspace.id).eq("id",parsed.data.transferToAccountId ?? "").is("archived_at",null).maybeSingle();
    if (destinationError || !destination || destination.id === account.id || destination.currency_code !== account.currency_code) {
      backToFinance("invalid-transfer",month);
    }
    transferToAccountId = destination.id;
  } else {
    const {data:category,error:categoryError} = await client.from("finance_categories")
      .select("id,kind").eq("workspace_id",workspace.id).eq("id",parsed.data.categoryId ?? "")
      .eq("kind",parsed.data.kind).is("archived_at",null).maybeSingle();
    if (categoryError || !category) backToFinance("category-required",month);
    categoryId = category.id;
  }
  const row = {
    workspace_id:workspace.id,account_id:account.id,category_id:categoryId,
    kind:parsed.data.kind,amount_minor:amount.toString(),currency_code:account.currency_code,
    occurred_on:parsed.data.occurredOn,note:parsed.data.note || null,
    transfer_to_account_id:transferToAccountId,
  };
  if (parsed.data.transactionId) {
    const {data,error} = await client.from("transactions").update(row)
      .eq("workspace_id",workspace.id).eq("id",parsed.data.transactionId).select("id").maybeSingle();
    if (error || !data) backToFinance("save-failed",month);
  } else {
    const {error} = await client.from("transactions").insert(row);
    if (error) backToFinance("save-failed",month);
  }
  refreshFinance();
  backToFinance(parsed.data.transactionId ? "transaction-updated" : "transaction-saved",month);
}

export async function deleteFinanceTransaction(formData: FormData): Promise<void> {
  const parsed = deleteTransactionSchema.safeParse({
    transactionId:value(formData,"transactionId"),confirmationName:value(formData,"confirmationName"),
  });
  const month = value(formData,"month");
  if (!parsed.success) backToFinance("invalid-delete",month);
  const {client,workspace} = await getCurrentWorkspace();
  const {data:transaction,error:transactionError} = await client.from("transactions")
    .select("id,kind,occurred_on,note,amount_minor").eq("workspace_id",workspace.id)
    .eq("id",parsed.data.transactionId).maybeSingle();
  if (transactionError || !transaction) backToFinance("save-failed",month);
  const expected = transaction.note?.trim() || `${transaction.kind} on ${transaction.occurred_on}`;
  if (parsed.data.confirmationName !== expected) backToFinance("confirmation-mismatch",month);
  const {error} = await client.from("transactions").delete().eq("workspace_id",workspace.id).eq("id",transaction.id);
  if (error) backToFinance("save-failed",month);
  refreshFinance();
  backToFinance("transaction-deleted",month);
}

export async function saveSavingsGoal(formData: FormData): Promise<void> {
  const parsed = savingsGoalSchema.safeParse({
    goalId:value(formData,"goalId") || undefined,name:value(formData,"name"),target:value(formData,"target"),
    currencyCode:value(formData,"currencyCode"),targetDate:value(formData,"targetDate"),
    linkedAccountId:value(formData,"linkedAccountId"),
  });
  const month = value(formData,"month");
  if (!parsed.success) backToFinance("invalid-savings-goal",month);
  const {client,workspace} = await getCurrentWorkspace();
  if (parsed.data.linkedAccountId) {
    const {data:account,error} = await client.from("financial_accounts").select("id,currency_code")
      .eq("workspace_id",workspace.id).eq("id",parsed.data.linkedAccountId).is("archived_at",null).maybeSingle();
    if (error || !account || account.currency_code !== parsed.data.currencyCode) backToFinance("invalid-savings-account",month);
  }
  const row = {
    workspace_id:workspace.id,name:parsed.data.name,target_minor:parseMoneyToMinor(parsed.data.target).toString(),
    currency_code:parsed.data.currencyCode,target_date:parsed.data.targetDate || null,
    linked_account_id:parsed.data.linkedAccountId || null,
  };
  if (parsed.data.goalId) {
    const {error} = await client.from("savings_goals").update(row).eq("workspace_id",workspace.id).eq("id",parsed.data.goalId);
    if (error) backToFinance("save-failed",month);
  } else {
    const {error} = await client.from("savings_goals").insert(row);
    if (error) backToFinance("save-failed",month);
  }
  refreshFinance();
  backToFinance("savings-saved",month);
}
