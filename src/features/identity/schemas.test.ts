import { describe, expect, it } from "vitest";
import { deleteAccountSchema, settingsSchema, signUpSchema } from "./schemas";

describe("identity validation", () => {
  it("requires a valid email and a strong enough signup password", () => {
    expect(signUpSchema.safeParse({ fullName: "A", email: "not-an-email", password: "short" }).success).toBe(false);
    expect(signUpSchema.safeParse({ fullName: "A", email: "a@example.com", password: "Eight123" }).success).toBe(true);
  });

  it("rejects invalid timezone and currency values before saving settings", () => {
    expect(settingsSchema.safeParse({ name: "Personal", timezone: "Nowhere/Invalid", currency: "NGN" }).success).toBe(false);
    expect(settingsSchema.safeParse({ name: "Personal", timezone: "Africa/Lagos", currency: "ngn" }).success).toBe(false);
    expect(settingsSchema.safeParse({ name: "Personal", timezone: "Africa/Lagos", currency: "NGN" }).success).toBe(true);
  });

  it("requires a valid email for account deletion confirmation", () => {
    expect(deleteAccountSchema.safeParse({ confirmationEmail: "not-an-email" }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ confirmationEmail: "owner@example.com" }).success).toBe(true);
  });
});
