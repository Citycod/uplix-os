import { z } from "zod";

export const prioritySchema = z.object({
  lifeAreaId: z.uuid(),
  title: z.string().trim().min(1, "Write a priority.").max(200),
  sortOrder: z.number().int().min(1).max(3),
  dueDate: z.iso.date().optional().or(z.literal("")),
});

export const weeklyReviewSchema = z.object({
  weekStart: z.iso.date(),
  wentWell: z.string().max(4000),
  avoided: z.string().max(4000),
  changeNext: z.string().max(4000),
  priorities: z.array(prioritySchema).max(12),
}).superRefine((input, context) => {
  const areaCounts = new Map<string, number>();
  for (const priority of input.priorities) {
    const count = (areaCounts.get(priority.lifeAreaId) ?? 0) + 1;
    areaCounts.set(priority.lifeAreaId, count);
    if (count > 3) context.addIssue({ code: "custom", path: ["priorities"], message: "Choose up to three priorities per life area." });
  }
  if (new Date(`${input.weekStart}T00:00:00.000Z`).getUTCDay() !== 1) {
    context.addIssue({ code: "custom", path: ["weekStart"], message: "The review week must start on Monday." });
  }
});

export type WeeklyReviewInput = z.infer<typeof weeklyReviewSchema>;
export type ReviewPriorityInput = z.infer<typeof prioritySchema>;

export type ReviewStats = {
  workspace_id?: string;
  life_area_id: string;
  tasks_completed: number;
  tasks_open_overdue: number;
  habit_done: number;
  habit_target: number;
  goals_moved: number;
  goals_neglected: number;
  wins_count: number;
  people_contacted_in_rhythm: number;
  people_overdue: number;
  pages_read: number;
  books_finished: number;
};
