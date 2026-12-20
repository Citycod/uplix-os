import { describe, expect, it } from "vitest";
import { weeklyReviewSchema } from "./schemas";

const base = {
  weekStart: "2026-12-07",
  wentWell: "",
  avoided: "",
  changeNext: "",
  priorities: [],
};

describe("weekly review validation", () => {
  it("accepts a Monday review week with three priorities in an area", () => {
    const lifeAreaId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const parsed = weeklyReviewSchema.safeParse({ ...base, priorities: [1, 2, 3].map((sortOrder) => ({ lifeAreaId, title: `Priority ${sortOrder}`, sortOrder, dueDate: "" })) });
    expect(parsed.success).toBe(true);
  });

  it("rejects a fourth priority in one area", () => {
    const lifeAreaId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const parsed = weeklyReviewSchema.safeParse({ ...base, priorities: [1, 2, 3, 4].map((sortOrder) => ({ lifeAreaId, title: `Priority ${sortOrder}`, sortOrder, dueDate: "" })) });
    expect(parsed.success).toBe(false);
  });

  it("rejects a review week that does not start on Monday", () => {
    expect(weeklyReviewSchema.safeParse({ ...base, weekStart: "2026-12-08" }).success).toBe(false);
  });
});
