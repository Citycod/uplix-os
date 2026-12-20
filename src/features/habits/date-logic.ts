import { addCalendarDays, dateInTimezone, weekStart } from "@/features/planning/date-logic";

export { addCalendarDays, dateInTimezone, weekStart };

export function weekdayNumber(day: string): number {
  const date = new Date(`${day}T00:00:00.000Z`);
  return date.getUTCDay() === 0 ? 7 : date.getUTCDay();
}

export function habitIsDue(habit: {
  schedule_type: string;
  weekdays: number[] | null;
  week_done: number;
  week_target: number;
}, day: string): boolean {
  if (habit.schedule_type === "daily") return true;
  if (habit.schedule_type === "weekdays") return (habit.weekdays ?? []).includes(weekdayNumber(day));
  return habit.week_done < habit.week_target;
}

export function localHour(instant: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat("en", { timeZone: timezone, hour: "2-digit", hourCycle: "h23" }).formatToParts(instant);
  return Number(parts.find((part) => part.type === "hour")?.value ?? 0);
}

export function heatmapDates(today: string, count = 84): string[] {
  return Array.from({ length: count }, (_, index) => addCalendarDays(today, index - count + 1));
}
