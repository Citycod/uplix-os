import { describe, expect, it } from "vitest";
import { personSchema, relationshipTagSchema } from "./schemas";

describe("People relationship tags", () => {
  it("accepts a partner relationship", () => {
    expect(relationshipTagSchema.safeParse("partner").success).toBe(true);
    expect(personSchema.safeParse({
      name: "My partner",
      relationshipTag: "partner",
      contactRhythmDays: null,
      nextFollowupAt: null,
      notes: "",
    }).success).toBe(true);
  });
});
