import { z } from "zod";
import { parseMoneyToMinor } from "@/lib/money";

const amountSchema = z.string().trim().min(1,"Enter an amount.").refine((value) => {
  try { return parseMoneyToMinor(value) > BigInt("0"); } catch { return false; }
}, "Enter a positive amount with up to two decimal places.");

export const accountTypes = ["cash","bank","wallet","savings"] as const;
export const transactionKinds = ["income","expense","transfer"] as const;
export const financeKinds = ["income","expense"] as const;

export const financeAccountSchema = z.object({
  name: z.string().trim().min(1,"Add an account name.").max(120),
  type: z.enum(accountTypes),
  currencyCode: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/,"Use a three-letter currency code."),
  openingBalance: z.string().trim().refine((value) => {
    try { parseMoneyToMinor(value); return true; } catch { return false; }
  },"Enter a non-negative amount with up to two decimal places."),
});

export const financeCategorySchema = z.object({
  name: z.string().trim().min(1,"Add a category name.").max(100),
  kind: z.enum(financeKinds),
});

export const financeTransactionSchema = z.object({
  transactionId: z.string().optional(),
  kind: z.enum(transactionKinds),
  amount: amountSchema,
  accountId: z.uuid("Choose an account."),
  categoryId: z.string().optional(),
  transferToAccountId: z.string().optional(),
  occurredOn: z.iso.date("Choose a valid date."),
  note: z.string().trim().max(2000),
}).superRefine((value, context) => {
  if (value.transactionId && !z.uuid().safeParse(value.transactionId).success) {
    context.addIssue({code:"custom",path:["transactionId"],message:"Transaction id is invalid."});
  }
  if (value.kind !== "transfer" && !value.categoryId) {
    context.addIssue({code:"custom",path:["categoryId"],message:"Choose a category."});
  }
  if (value.kind === "transfer" && !value.transferToAccountId) {
    context.addIssue({code:"custom",path:["transferToAccountId"],message:"Choose a destination account."});
  }
});

export const savingsGoalSchema = z.object({
  goalId: z.string().optional(),
  name: z.string().trim().min(1,"Add a savings goal name.").max(160),
  target: amountSchema,
  currencyCode: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  targetDate: z.union([z.literal(""),z.iso.date()]),
  linkedAccountId: z.union([z.literal(""),z.uuid()]),
}).superRefine((value, context) => {
  if (value.goalId && !z.uuid().safeParse(value.goalId).success) {
    context.addIssue({code:"custom",path:["goalId"],message:"Savings goal id is invalid."});
  }
});

export const archiveIdSchema = z.object({ id: z.uuid() });
export const deleteFinanceAccountSchema = z.object({
  id: z.uuid(),
  confirmationName: z.string().trim().min(1).max(120),
});
export const deleteTransactionSchema = z.object({
  transactionId: z.uuid(),
  confirmationName: z.string().trim().min(1).max(240),
});

export type FinanceAccountInput = z.infer<typeof financeAccountSchema>;
export type FinanceCategoryInput = z.infer<typeof financeCategorySchema>;
export type FinanceTransactionInput = z.infer<typeof financeTransactionSchema>;
export type SavingsGoalInput = z.infer<typeof savingsGoalSchema>;
