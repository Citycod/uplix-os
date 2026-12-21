import { describe,expect,it } from "vitest";
import { deleteFinanceAccountSchema,financeAccountSchema,financeCategorySchema,financeTransactionSchema,savingsGoalSchema } from "./schemas";

describe("financeAccountSchema",() => {
  it("accepts a trimmed account and an exact opening amount",() => {
    expect(financeAccountSchema.parse({name:" Everyday ",type:"bank",currencyCode:"ngn",openingBalance:"1,000.01"}))
      .toEqual({name:"Everyday",type:"bank",currencyCode:"NGN",openingBalance:"1,000.01"});
  });
  it("rejects negative or over-precision opening amounts",() => {
    expect(financeAccountSchema.safeParse({name:"Cash",type:"cash",currencyCode:"NGN",openingBalance:"-0.01"}).success).toBe(false);
    expect(financeAccountSchema.safeParse({name:"Cash",type:"cash",currencyCode:"NGN",openingBalance:"0.001"}).success).toBe(false);
  });
});
describe("financeCategorySchema",() => {
  it("accepts only income and expense categories",() => {
    expect(financeCategorySchema.safeParse({name:"Client work",kind:"income"}).success).toBe(true);
    expect(financeCategorySchema.safeParse({name:"Transfer",kind:"transfer"}).success).toBe(false);
  });
});
describe("deleteFinanceAccountSchema",() => {
  it("requires an account id and a confirmation name",() => {
    expect(deleteFinanceAccountSchema.safeParse({id:"11111111-1111-4111-8111-111111111111",confirmationName:"Bank"}).success).toBe(true);
    expect(deleteFinanceAccountSchema.safeParse({id:"bad",confirmationName:""}).success).toBe(false);
  });
});
describe("financeTransactionSchema",() => {
  const base = {amount:"0.01",accountId:"11111111-1111-4111-8111-111111111111",occurredOn:"2026-12-20",note:""};
  it("requires matching form fields by transaction type",() => {
    expect(financeTransactionSchema.safeParse({...base,kind:"expense",categoryId:"22222222-2222-4222-8222-222222222222"}).success).toBe(true);
    expect(financeTransactionSchema.safeParse({...base,kind:"expense"}).success).toBe(false);
    expect(financeTransactionSchema.safeParse({...base,kind:"transfer",transferToAccountId:"33333333-3333-4333-8333-333333333333"}).success).toBe(true);
    expect(financeTransactionSchema.safeParse({...base,kind:"transfer"}).success).toBe(false);
  });
  it("rejects non-positive amounts and invalid transaction ids",() => {
    expect(financeTransactionSchema.safeParse({...base,kind:"expense",amount:"0",categoryId:"22222222-2222-4222-8222-222222222222"}).success).toBe(false);
    expect(financeTransactionSchema.safeParse({...base,kind:"expense",transactionId:"bad",categoryId:"22222222-2222-4222-8222-222222222222"}).success).toBe(false);
  });
});
describe("savingsGoalSchema",() => {
  it("validates target, target date and optional account id",() => {
    expect(savingsGoalSchema.safeParse({name:"Emergency fund",target:"1,000.00",currencyCode:"NGN",targetDate:"2027-01-01",linkedAccountId:""}).success).toBe(true);
    expect(savingsGoalSchema.safeParse({name:"Fund",target:"-1",currencyCode:"NGN",targetDate:"",linkedAccountId:""}).success).toBe(false);
  });
});
