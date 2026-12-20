import { describe, expect, it } from "vitest";
import { addCalendarDays, addCalendarMonths, dateInTimezone, isCalendarDate, isoWeekNumber, monthGridStart, rolloverAction, weekStart } from "./date-logic";

describe("workspace calendar dates", () => {
  it("uses the workspace timezone across midnight", () => {
    const instant = new Date("2026-12-19T23:30:00.000Z");
    expect(dateInTimezone(instant, "UTC")).toBe("2026-12-19");
    expect(dateInTimezone(instant, "Africa/Lagos")).toBe("2026-12-20");
  });

  it("adds calendar days across month and leap-year boundaries", () => {
    expect(addCalendarDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addCalendarDays("2024-02-29", 1)).toBe("2024-03-01");
  });

  it("starts planner weeks on Monday and includes the preceding Monday for a month", () => {
    expect(weekStart("2026-12-20")).toBe("2026-12-14");
    expect(monthGridStart("2026-12-20")).toBe("2026-11-30");
  });

  it("moves planner months and calculates ISO week numbers", () => {
    expect(addCalendarMonths("2026-12-20", 1)).toBe("2027-01-01");
    expect(isoWeekNumber("2026-12-20")).toBe(51);
  });

  it("rejects impossible calendar dates", () => {
    expect(isCalendarDate("2026-12-20")).toBe(true);
    expect(isCalendarDate("2026-02-30")).toBe(false);
  });
});

describe("task rollover", () => {
  it("rolls an overdue task once and increments its count", () => {
    expect(rolloverAction({ dueDate: "2026-12-19", rollCount: 2, status: "open" }, "2026-12-20")).toEqual({ kind: "roll", dueDate: "2026-12-20", rollCount: 3 });
  });

  it("asks for a decision after three rolls", () => {
    expect(rolloverAction({ dueDate: "2026-12-19", rollCount: 3, status: "open" }, "2026-12-20")).toEqual({ kind: "decide" });
  });

  it("does not roll tasks due today or tasks that are not open", () => {
    expect(rolloverAction({ dueDate: "2026-12-20", rollCount: 1, status: "open" }, "2026-12-20")).toEqual({ kind: "none" });
    expect(rolloverAction({ dueDate: "2026-12-19", rollCount: 1, status: "completed" }, "2026-12-20")).toEqual({ kind: "none" });
  });
});
