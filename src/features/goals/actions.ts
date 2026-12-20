"use server";

import { revalidatePath } from "next/cache";
import { getCurrentWorkspace } from "@/features/identity/queries";
import { completeTaskSchema, goalSchema, milestoneSchema, milestoneStatusSchema, taskSchema, updateTaskSchema, type GoalInput, type MilestoneInput, type TaskInput, type UpdateTaskInput } from "./schemas";

type ActionResult = { ok: true; id?: string } | { ok: false; error: string };
const invalid = (error: string): ActionResult => ({ ok: false, error });
function refreshTaskViews() {
  revalidatePath("/app/today");
  revalidatePath("/app/planner");
  revalidatePath("/app/add");
}

export async function createGoal(input: GoalInput): Promise<ActionResult> {
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check the goal details.");
  const { client, workspace } = await getCurrentWorkspace();
  const value = parsed.data;
  const { data, error } = await client.from("goals").insert({
    workspace_id: workspace.id, life_area_id: value.lifeAreaId, parent_goal_id: value.parentGoalId ?? null,
    title: value.title, why: value.why || null, period_type: value.periodType, start_date: value.startDate,
    due_date: value.dueDate, metric_type: value.metricType, target_value: value.targetValue ?? null, unit: value.unit || null,
  }).select("id").single();
  if (error) return invalid("Goal could not be saved. Check its life area and parent goal.");
  revalidatePath("/app/goals");
  return { ok: true, id: data.id };
}

export async function createMilestone(input: MilestoneInput): Promise<ActionResult> {
  const parsed = milestoneSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check the milestone.");
  const { client, workspace } = await getCurrentWorkspace();
  const { error } = await client.from("goal_milestones").insert({ workspace_id: workspace.id, goal_id: parsed.data.goalId, title: parsed.data.title, due_date: parsed.data.dueDate ?? null });
  if (error) return invalid("Milestone could not be saved.");
  revalidatePath(`/app/goals/${parsed.data.goalId}`);
  return { ok: true };
}

export async function setMilestoneCompleted(input: { milestoneId: string; goalId: string; completed: boolean }): Promise<ActionResult> {
  const parsed = milestoneStatusSchema.safeParse(input);
  if (!parsed.success) return invalid("Milestone could not be updated.");
  const { client, workspace } = await getCurrentWorkspace();
  const { error } = await client.from("goal_milestones").update({ status: parsed.data.completed ? "completed" : "open", completed_at: parsed.data.completed ? new Date().toISOString() : null }).eq("workspace_id", workspace.id).eq("goal_id", parsed.data.goalId).eq("id", parsed.data.milestoneId);
  if (error) return invalid("Milestone could not be updated.");
  revalidatePath(`/app/goals/${parsed.data.goalId}`);
  revalidatePath("/app/goals");
  return { ok: true };
}

export async function createTask(input: TaskInput): Promise<ActionResult> {
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check the task details.");
  const { client, workspace } = await getCurrentWorkspace();
  if (parsed.data.goalIds.length) {
    const { data: goals, error: goalError } = await client.from("goals").select("id").eq("workspace_id", workspace.id).in("id", parsed.data.goalIds);
    if (goalError || goals?.length !== parsed.data.goalIds.length) return invalid("Choose goals from your workspace.");
  }
  const { data: task, error } = await client.from("tasks").insert({ workspace_id: workspace.id, title: parsed.data.title, notes: parsed.data.notes || null, due_date: parsed.data.dueDate ?? null, priority: parsed.data.priority }).select("id").single();
  if (error) return invalid("Task could not be saved.");
  if (parsed.data.goalIds.length) {
    const { error: linkError } = await client.from("task_goal_links").insert(parsed.data.goalIds.map((goalId) => ({ workspace_id: workspace.id, task_id: task.id, goal_id: goalId })));
    if (linkError) {
      await client.from("tasks").delete().eq("workspace_id", workspace.id).eq("id", task.id);
      return invalid("Task could not be linked to those goals.");
    }
  }
  revalidatePath("/app/goals");
  refreshTaskViews();
  for (const goalId of parsed.data.goalIds) revalidatePath(`/app/goals/${goalId}`);
  return { ok: true };
}

export async function updateTask(input: UpdateTaskInput): Promise<ActionResult> {
  const parsed = updateTaskSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check the task details.");
  const { client, workspace } = await getCurrentWorkspace();
  const { taskId, goalIds, ...value } = parsed.data;
  if (goalIds.length) {
    const { data: goals, error: goalError } = await client.from("goals").select("id").eq("workspace_id", workspace.id).in("id", goalIds);
    if (goalError || goals?.length !== goalIds.length) return invalid("Choose goals from your workspace.");
  }
  const { error } = await client.from("tasks").update({ title: value.title, notes: value.notes || null, due_date: value.dueDate ?? null, priority: value.priority }).eq("workspace_id", workspace.id).eq("id", taskId);
  if (error) return invalid("Task could not be updated.");
  const { error: deleteError } = await client.from("task_goal_links").delete().eq("workspace_id", workspace.id).eq("task_id", taskId);
  if (deleteError) return invalid("Task details were saved, but its goal links could not be updated.");
  if (goalIds.length) {
    const { error: linkError } = await client.from("task_goal_links").insert(goalIds.map((goalId) => ({ workspace_id: workspace.id, task_id: taskId, goal_id: goalId })));
    if (linkError) return invalid("Task details were saved, but its goal links could not be updated.");
  }
  revalidatePath("/app/goals");
  refreshTaskViews();
  return { ok: true };
}

export async function setTaskCompleted(input: { taskId: string; completed: boolean }): Promise<ActionResult> {
  const parsed = completeTaskSchema.safeParse(input);
  if (!parsed.success) return invalid("Task could not be updated.");
  const { client, workspace } = await getCurrentWorkspace();
  const { error } = await client.from("tasks").update({ status: parsed.data.completed ? "completed" : "open", completed_at: parsed.data.completed ? new Date().toISOString() : null }).eq("workspace_id", workspace.id).eq("id", parsed.data.taskId);
  if (error) return invalid("Task could not be updated.");
  revalidatePath("/app/goals");
  refreshTaskViews();
  return { ok: true };
}
