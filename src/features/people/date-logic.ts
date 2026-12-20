import { dateInTimezone } from "@/features/planning/date-logic";

export function relativeContactDate(value: string | null, today: string, timezone: string) {
  if (!value) return "No contact logged";
  const day = dateInTimezone(new Date(value), timezone);
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}
