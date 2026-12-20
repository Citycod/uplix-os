import { describe, expect, it } from "vitest";
import { goalSchema, taskSchema } from "./schemas";

const id = "123e4567-e89b-42d3-a456-426614174000";

describe("goalSchema", () => {
  it("accepts a valid year goal with an integer target", () => {
    expect(goalSchema.safeParse({ title: "Save for a new laptop", lifeAreaId: id, periodType: "year", startDate: "2026-01-01", dueDate: "2026-12-31", metricType: "amount", targetValue: 25000000 }).success).toBe(true);
  });

  it("rejects a due date before the start date", () => {
    expect(goalSchema.safeParse({ title: "Goal", lifeAreaId: id, periodType: "year", startDate: "2026-12-31", dueDate: "2026-01-01", metricType: "tasks" }).success).toBe(false);
  });

  it("rejects fractional target values", () => {
    expect(goalSchema.safeParse({ title: "Goal", lifeAreaId: id, periodType: "year", startDate: "2026-01-01", dueDate: "2026-12-31", metricType: "amount", targetValue: 2.5 }).success).toBe(false);
  });
});

describe("taskSchema", () => {
  it("allows a task to feed more than one goal", () => {
    expect(taskSchema.safeParse({ title: "Publish the first article", priority: "high", goalIds: [id, "123e4567-e89b-42d3-a456-426614174001"] }).success).toBe(true);
  });

  it("rejects duplicate goal links", () => {
    expect(taskSchema.safeParse({ title: "Publish the first article", priority: "normal", goalIds: [id, id] }).success).toBe(false);
  });
});
