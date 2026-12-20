import { z } from "zod";

export const goalSchema = z.object({
  title: z.string().trim().min(1, "Add a goal title.").max(200),
  why: z.string().trim().max(2000).optional(),
  lifeAreaId: z.uuid(),
  parentGoalId: z.uuid().optional(),
  periodType: z.enum(["year", "quarter", "month", "week"]),
  startDate: z.iso.date(),
  dueDate: z.iso.date(),
  metricType: z.enum(["tasks", "count", "amount", "streak"]),
  targetValue: z.number().int().positive().optional(),
  unit: z.string().trim().max(40).optional(),
}).refine((value) => value.dueDate >= value.startDate, { path: ["dueDate"], message: "Due date must be on or after the start date." });
export type GoalInput = z.infer<typeof goalSchema>;

export const milestoneSchema = z.object({ goalId: z.uuid(), title: z.string().trim().min(1).max(200), dueDate: z.iso.date().optional() });
export type MilestoneInput = z.infer<typeof milestoneSchema>;
export const milestoneStatusSchema = z.object({ milestoneId: z.uuid(), goalId: z.uuid(), completed: z.boolean() });

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Add a task title.").max(200),
  notes: z.string().trim().max(2000).optional(),
  dueDate: z.iso.date().optional(),
  priority: z.enum(["low", "normal", "high"]),
  goalIds: z.array(z.uuid()).max(10).refine((ids) => new Set(ids).size === ids.length, "Choose each goal once."),
});
export type TaskInput = z.infer<typeof taskSchema>;
export const updateTaskSchema = taskSchema.extend({ taskId: z.uuid() });
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export const completeTaskSchema = z.object({ taskId: z.uuid(), completed: z.boolean() });
