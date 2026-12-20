export function dateInTimezone(instant: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function addCalendarDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function weekStart(day: string): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  const weekday = date.getUTCDay();
  return addCalendarDays(day, -(weekday === 0 ? 6 : weekday - 1));
}

export function monthGridStart(day: string): string {
  const first = `${day.slice(0, 7)}-01`;
  return weekStart(first);
}

export function addCalendarMonths(day: string, amount: number): string {
  const date = new Date(`${day.slice(0, 7)}-01T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return date.toISOString().slice(0, 10);
}

export function isoWeekNumber(day: string): number {
  const date = new Date(`${day}T00:00:00.000Z`);
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil((((date.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
}

export type RolloverState = { dueDate: string | null; rollCount: number; status: string };
export type RolloverAction = { kind: "none" } | { kind: "roll"; dueDate: string; rollCount: number } | { kind: "decide" };

export function rolloverAction(task: RolloverState, today: string): RolloverAction {
  if (task.status !== "open" || !task.dueDate || task.dueDate >= today) return { kind: "none" };
  if (task.rollCount >= 3) return { kind: "decide" };
  return { kind: "roll", dueDate: today, rollCount: task.rollCount + 1 };
}
