import { z } from "zod";

export const habitSchema = z.object({
  name: z.string().trim().min(1, "Add a habit name.").max(160),
  lifeAreaId: z.uuid(),
  scheduleType: z.enum(["daily", "weekdays", "times_per_week"]),
  weekdays: z.array(z.number().int().min(1).max(7)).max(7),
  targetPerWeek: z.number().int().min(1).max(7).optional(),
  isPrivate: z.boolean(),
}).refine((value) => {
  if (value.scheduleType === "daily") return value.weekdays.length === 0 && value.targetPerWeek === undefined;
  if (value.scheduleType === "weekdays") return value.weekdays.length > 0 && new Set(value.weekdays).size === value.weekdays.length && value.targetPerWeek === undefined;
  return value.weekdays.length === 0 && value.targetPerWeek !== undefined;
}, { path: ["scheduleType"], message: "Choose schedule details that match the selected frequency." });
export type HabitInput = z.infer<typeof habitSchema>;

export const habitIdSchema = z.object({ habitId: z.uuid() });
export const habitLogSchema = z.object({ habitId: z.uuid(), logDate: z.iso.date(), done: z.boolean(), note: z.string().max(2000).optional() });
export const dailyEntrySchema = z.object({
  entryDate: z.iso.date(),
  did: z.string().trim().max(4000),
  carriesOver: z.string().trim().max(4000),
  win: z.string().trim().max(2000),
});
export const manualWinSchema = z.object({
  title: z.string().trim().min(1, "Describe the win.").max(300),
  lifeAreaId: z.uuid().optional(),
  achievedOn: z.iso.date(),
});
export const taskWinSchema = z.object({ taskId: z.uuid() });
export type ManualWinInput = z.infer<typeof manualWinSchema>;
