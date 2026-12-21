"use client";

import { useState } from "react";
import { saveFinanceTransaction } from "../actions";
import { transactionKinds } from "../schemas";

type TransactionKind = (typeof transactionKinds)[number];
type Account = { id: string; name: string; type: string; currency_code: string };
type Category = { id: string; name: string; kind: string };
type Transaction = {
  id: string;
  kind: string;
  amount_minor: number | string;
  account_id: string;
  category_id: string | null;
  transfer_to_account_id: string | null;
  occurred_on: string;
  note: string | null;
};

function amountInput(value: string | number): string {
  const minor = BigInt(String(value));
  const absolute = minor < BigInt("0") ? -minor : minor;
  return `${minor < BigInt("0") ? "-" : ""}${absolute / BigInt("100")}.${(absolute % BigInt("100")).toString().padStart(2, "0")}`;
}

function accountOptionLabel(account: Account): string {
  return `${account.name} · ${account.type[0]?.toUpperCase() ?? ""}${account.type.slice(1)} · ${account.currency_code}`;
}

export function FinanceTransactionForm({
  transaction,
  accounts,
  categories,
  month,
  today,
  defaultKind = "expense",
}: {
  transaction?: Transaction;
  accounts: Account[];
  categories: Category[];
  month: string;
  today?: string;
  defaultKind?: TransactionKind;
}) {
  const [kind, setKind] = useState<TransactionKind>(
    transaction && transactionKinds.includes(transaction.kind as TransactionKind)
      ? transaction.kind as TransactionKind
      : defaultKind,
  );
  const id = transaction?.id ?? "new";
  const relevantCategories = categories.filter((category) => category.kind === kind);
  const isTransfer = kind === "transfer";

  return <form className="finance-form" action={saveFinanceTransaction}>
    <input type="hidden" name="month" value={month} />
    {transaction && <input type="hidden" name="transactionId" value={transaction.id} />}
    <div className="finance-form-grid">
      <div className="field"><label htmlFor={`transaction-kind-${id}`}>Type</label><select id={`transaction-kind-${id}`} name="kind" value={kind} onChange={(event) => setKind(event.target.value as TransactionKind)}>{transactionKinds.map((item) => <option value={item} key={item}>{item[0]?.toUpperCase()}{item.slice(1)}</option>)}</select></div>
      <div className="field"><label htmlFor={`transaction-amount-${id}`}>Amount</label><input id={`transaction-amount-${id}`} name="amount" inputMode="decimal" defaultValue={transaction ? amountInput(transaction.amount_minor) : ""} placeholder="0.00" required /></div>
      <div className="field"><label htmlFor={`transaction-account-${id}`}>Account money comes from</label><select id={`transaction-account-${id}`} name="accountId" defaultValue={transaction?.account_id ?? ""} required>{accounts.map((account) => <option key={account.id} value={account.id}>{accountOptionLabel(account)}</option>)}</select></div>
      {isTransfer
        ? <div className="field"><label htmlFor={`transaction-destination-${id}`}>Transfer to your account</label><select id={`transaction-destination-${id}`} name="transferToAccountId" defaultValue={transaction?.transfer_to_account_id ?? ""} required><option value="">Choose destination account</option>{accounts.map((account) => <option key={account.id} value={account.id}>{accountOptionLabel(account)}</option>)}</select></div>
        : <div className="field"><label htmlFor={`transaction-category-${id}`}>Category</label><select id={`transaction-category-${id}`} name="categoryId" defaultValue={transaction?.category_id ?? ""} required><option value="">Choose {kind} category</option>{relevantCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>}
      <div className="field"><label htmlFor={`transaction-date-${id}`}>Date</label><input id={`transaction-date-${id}`} name="occurredOn" type="date" defaultValue={transaction?.occurred_on ?? today} required /></div>
    </div>
    <div className="field"><label htmlFor={`transaction-note-${id}`}>Note <span className="field-hint">Optional</span></label><input id={`transaction-note-${id}`} name="note" defaultValue={transaction?.note ?? ""} maxLength={2000} /></div>
    <button className="secondary-button" type="submit">{transaction ? "Save transaction" : "Add transaction"}</button>
  </form>;
}
