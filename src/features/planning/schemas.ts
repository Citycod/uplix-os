import { z } from "zod";

export const pinTaskSchema = z.object({ taskId: z.uuid(), day: z.iso.date(), pinned: z.boolean() });
export const rolloverSchema = z.object({ day: z.iso.date() });
export const resolveRolloverSchema = z.object({
  taskId: z.uuid(),
  day: z.iso.date(),
  choice: z.enum(["do", "reschedule", "drop"]),
  rescheduleDate: z.iso.date().optional(),
}).refine((value) => value.choice !== "reschedule" || (!!value.rescheduleDate && value.rescheduleDate >= value.day), {
  path: ["rescheduleDate"], message: "Choose a date today or later.",
});
export const rescheduleTaskSchema = z.object({ taskId: z.uuid(), dueDate: z.iso.date() });
