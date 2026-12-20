import { describe, expect, it } from "vitest";
import { dateInTimezone, habitIsDue, heatmapDates, localHour, weekdayNumber } from "./date-logic";

describe("habit calendar rules", () => {
  it("uses workspace day boundaries and the Monday=1 weekday convention", () => {
    const instant = new Date("2026-12-19T23:30:00.000Z");
    expect(dateInTimezone(instant, "Africa/Lagos")).toBe("2026-12-20");
    expect(weekdayNumber("2026-12-14")).toBe(1);
    expect(weekdayNumber("2026-12-20")).toBe(7);
  });

  it("selects due weekdays and times-per-week habits", () => {
    expect(habitIsDue({ schedule_type: "weekdays", weekdays: [1, 3, 5], week_done: 0, week_target: 3 }, "2026-12-16")).toBe(true);
    expect(habitIsDue({ schedule_type: "weekdays", weekdays: [1, 3, 5], week_done: 0, week_target: 3 }, "2026-12-17")).toBe(false);
    expect(habitIsDue({ schedule_type: "times_per_week", weekdays: null, week_done: 1, week_target: 2 }, "2026-12-17")).toBe(true);
    expect(habitIsDue({ schedule_type: "times_per_week", weekdays: null, week_done: 2, week_target: 2 }, "2026-12-17")).toBe(false);
  });

  it("creates exactly twelve weeks of heatmap dates ending today", () => {
    const days = heatmapDates("2026-12-20");
    expect(days).toHaveLength(84);
    expect(days[0]).toBe("2026-09-28");
    expect(days.at(-1)).toBe("2026-12-20");
  });

  it("opens evening reflection after six in the workspace timezone", () => {
    expect(localHour(new Date("2026-12-20T17:00:00.000Z"), "Africa/Lagos")).toBe(18);
    expect(localHour(new Date("2026-12-20T17:00:00.000Z"), "UTC")).toBe(17);
  });
});
