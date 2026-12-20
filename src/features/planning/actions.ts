"use server";

import { revalidatePath } from "next/cache";
import { getCurrentWorkspace } from "@/features/identity/queries";
import { dateInTimezone } from "./date-logic";
import { pinTaskSchema, rescheduleTaskSchema, resolveRolloverSchema, rolloverSchema } from "./schemas";

type ActionResult = { ok: true; updates?: number } | { ok: false; error: string };
const invalid = (error: string): ActionResult => ({ ok: false, error });
function refreshPlanning() {
  revalidatePath("/app/today");
  revalidatePath("/app/planner");
  revalidatePath("/app/add");
}

export async function pinTodayTask(input: { taskId: string; day: string; pinned: boolean }): Promise<ActionResult> {
  const parsed = pinTaskSchema.safeParse(input);
  if (!parsed.success) return invalid("This task could not be pinned.");
  const { client, workspace } = await getCurrentWorkspace();
  if (parsed.data.day !== dateInTimezone(new Date(), workspace.timezone)) return invalid("Today changed. Refresh the page and try again.");
  const { data, error } = await client.rpc("set_today_top3", {
    p_task_id: parsed.data.taskId, p_day: parsed.data.day, p_pin: parsed.data.pinned,
  });
  if (error) return invalid("This task could not be pinned.");
  if (data === "limit") return invalid("Your Top 3 already has three tasks. Unpin one to add another.");
  if (data === "not_today") return invalid("Only open tasks due today can be pinned.");
  if (data === "invalid_day") return invalid("Today changed. Refresh the page and try again.");
  if (data !== "ok") return invalid("This task is no longer available.");
  refreshPlanning();
  return { ok: true };
}

export async function rollOverdueTasks(input: { day: string }): Promise<ActionResult> {
  const parsed = rolloverSchema.safeParse(input);
  if (!parsed.success) return invalid("Overdue tasks could not be carried forward.");
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(new Date(), workspace.timezone);
  if (parsed.data.day !== today) return invalid("Today changed. Refresh the page and try again.");
  const { data, error } = await client.rpc("roll_overdue_tasks", { p_workspace_id: workspace.id, p_today: today });
  if (error) return invalid("Overdue tasks could not be carried forward.");
  if (data > 0) refreshPlanning();
  return { ok: true, updates: data };
}

export async function resolveTaskRollover(input: { taskId: string; day: string; choice: "do" | "reschedule" | "drop"; rescheduleDate?: string }): Promise<ActionResult> {
  const parsed = resolveRolloverSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Choose what to do with this task.");
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(new Date(), workspace.timezone);
  if (parsed.data.day !== today) return invalid("Today changed. Refresh the page and try again.");
  const changes = parsed.data.choice === "drop"
    ? { status: "cancelled" as const, completed_at: null, is_top3_for: null }
    : { status: "open" as const, completed_at: null, is_top3_for: null, due_date: parsed.data.choice === "do" ? today : parsed.data.rescheduleDate as string, roll_count: 0 };
  const { data, error } = await client.from("tasks").update(changes).eq("workspace_id", workspace.id).eq("id", parsed.data.taskId).eq("status", "open").lt("due_date", today).gte("roll_count", 3).select("id");
  if (error || !data?.length) return invalid("This rollover decision is no longer available. Refresh the page.");
  refreshPlanning();
  return { ok: true };
}

export async function rescheduleTask(input: { taskId: string; dueDate: string }): Promise<ActionResult> {
  const parsed = rescheduleTaskSchema.safeParse(input);
  if (!parsed.success) return invalid("Choose a valid task date.");
  const { client, workspace } = await getCurrentWorkspace();
  const { error } = await client.from("tasks").update({ due_date: parsed.data.dueDate, is_top3_for: null }).eq("workspace_id", workspace.id).eq("id", parsed.data.taskId);
  if (error) return invalid("Task could not be rescheduled.");
  refreshPlanning();
  return { ok: true };
}
