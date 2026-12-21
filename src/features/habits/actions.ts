"use server";

import { revalidatePath } from "next/cache";
import { getCurrentWorkspace } from "@/features/identity/queries";
import { addCalendarDays, dateInTimezone } from "./date-logic";
import { dailyEntrySchema, habitIdSchema, habitLogSchema, habitSchema, manualWinSchema, taskWinSchema, type HabitInput, type ManualWinInput } from "./schemas";

type ActionResult = { ok: true; duplicate?: boolean } | { ok: false; error: string };
const invalid = (error: string): ActionResult => ({ ok: false, error });
function refreshHabitViews() {
  revalidatePath("/app/habits");
  revalidatePath("/app/today");
}

function scheduleFields(value: HabitInput) {
  return {
    name: value.name,
    life_area_id: value.lifeAreaId,
    schedule_type: value.scheduleType,
    weekdays: value.scheduleType === "weekdays" ? value.weekdays : null,
    target_per_week: value.scheduleType === "times_per_week" ? value.targetPerWeek ?? null : null,
    is_private: value.isPrivate,
  };
}

export async function createHabit(input: HabitInput): Promise<ActionResult> {
  const parsed = habitSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check the habit details.");
  const { client, workspace } = await getCurrentWorkspace();
  const { data: area, error: areaError } = await client.from("life_areas").select("id").eq("workspace_id", workspace.id).eq("id", parsed.data.lifeAreaId).maybeSingle();
  if (areaError || !area) return invalid("Choose a life area from your workspace.");
  const { error } = await client.from("habits").insert({ workspace_id: workspace.id, ...scheduleFields(parsed.data) });
  if (error) return invalid("Habit could not be saved. Check its schedule.");
  refreshHabitViews();
  return { ok: true };
}

export async function updateHabit(input: HabitInput & { habitId: string }): Promise<ActionResult> {
  const parsed = habitSchema.extend({ habitId: habitIdSchema.shape.habitId }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check the habit details.");
  const { client, workspace } = await getCurrentWorkspace();
  const { habitId, ...value } = parsed.data;
  const { error } = await client.from("habits").update(scheduleFields(value)).eq("workspace_id", workspace.id).eq("id", habitId);
  if (error) return invalid("Habit could not be updated. Check its schedule.");
  refreshHabitViews();
  return { ok: true };
}

export async function archiveHabit(input: { habitId: string }): Promise<ActionResult> {
  const parsed = habitIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Habit could not be archived.");
  const { client, workspace } = await getCurrentWorkspace();
  const { error } = await client.from("habits").update({ active: false }).eq("workspace_id", workspace.id).eq("id", parsed.data.habitId);
  if (error) return invalid("Habit could not be archived.");
  refreshHabitViews();
  return { ok: true };
}

export async function restoreHabit(input: { habitId: string }): Promise<ActionResult> {
  const parsed = habitIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Habit could not be restored.");
  const { client, workspace } = await getCurrentWorkspace();
  const { data, error } = await client.from("habits").update({ active: true })
    .eq("workspace_id", workspace.id).eq("id", parsed.data.habitId).eq("active", false).select("id").maybeSingle();
  if (error || !data) return invalid("Habit could not be restored.");
  refreshHabitViews();
  return { ok: true };
}

export async function setHabitLog(input: { habitId: string; logDate: string; done: boolean; note?: string }): Promise<ActionResult> {
  const parsed = habitLogSchema.safeParse(input);
  if (!parsed.success) return invalid("Habit check-in could not be saved.");
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(new Date(), workspace.timezone);
  if (parsed.data.logDate > today) return invalid("You cannot log a habit in the future.");
  if (parsed.data.logDate < addCalendarDays(today, -30)) return invalid("Habit check-ins older than 30 days are read-only.");
  const { data: habit, error: habitError } = await client.from("habits").select("id").eq("workspace_id", workspace.id).eq("id", parsed.data.habitId).maybeSingle();
  if (habitError || !habit) return invalid("This habit is no longer available.");
  const { error } = await client.from("habit_logs").upsert({
    workspace_id: workspace.id, habit_id: parsed.data.habitId, log_date: parsed.data.logDate, done: parsed.data.done, note: parsed.data.note ?? null,
  }, { onConflict: "workspace_id,habit_id,log_date" });
  if (error) return invalid("Habit check-in could not be saved.");
  refreshHabitViews();
  return { ok: true };
}

export async function saveDailyEntry(input: { entryDate: string; did: string; carriesOver: string; win: string }): Promise<ActionResult> {
  const parsed = dailyEntrySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check your reflection.");
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(new Date(), workspace.timezone);
  if (parsed.data.entryDate !== today) return invalid("Today changed. Refresh your reflection and try again.");
  const { error } = await client.from("daily_entries").upsert({
    workspace_id: workspace.id, entry_date: today, did: parsed.data.did, carries_over: parsed.data.carriesOver, win: parsed.data.win,
  }, { onConflict: "workspace_id,entry_date" });
  if (error) return invalid("Your reflection could not be saved.");
  revalidatePath("/app/today");
  return { ok: true };
}

export async function addManualWin(input: ManualWinInput): Promise<ActionResult> {
  const parsed = manualWinSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check your win.");
  const { client, workspace } = await getCurrentWorkspace();
  if (parsed.data.achievedOn > dateInTimezone(new Date(), workspace.timezone)) return invalid("Choose today or an earlier date.");
  if (parsed.data.lifeAreaId) {
    const { data: area } = await client.from("life_areas").select("id").eq("workspace_id", workspace.id).eq("id", parsed.data.lifeAreaId).maybeSingle();
    if (!area) return invalid("Choose a life area from your workspace.");
  }
  const { error } = await client.from("wins").insert({
    workspace_id: workspace.id, title: parsed.data.title, achieved_on: parsed.data.achievedOn,
    life_area_id: parsed.data.lifeAreaId ?? null, source: "manual", source_id: null,
  });
  if (error) return invalid("Win could not be saved.");
  revalidatePath("/app/wins");
  revalidatePath("/app/today");
  return { ok: true };
}

export async function addTaskAsWin(input: { taskId: string }): Promise<ActionResult> {
  const parsed = taskWinSchema.safeParse(input);
  if (!parsed.success) return invalid("Task could not be added as a win.");
  const { client, workspace } = await getCurrentWorkspace();
  const { data: task, error: taskError } = await client.from("tasks").select("id,title,status,completed_at").eq("workspace_id", workspace.id).eq("id", parsed.data.taskId).maybeSingle();
  if (taskError || !task || task.status !== "completed") return invalid("Complete this task before adding it as a win.");
  const { data: links, error: linksError } = await client.from("task_goal_links").select("goal_id").eq("workspace_id", workspace.id).eq("task_id", task.id);
  if (linksError) return invalid("Task goals could not be loaded.");
  const goalIds = (links ?? []).map((link) => link.goal_id);
  const { data: goals, error: goalsError } = goalIds.length
    ? await client.from("goals").select("life_area_id").eq("workspace_id", workspace.id).in("id", goalIds)
    : { data: [], error: null };
  if (goalsError) return invalid("Task goals could not be loaded.");
  const completedOn = task.completed_at ? dateInTimezone(new Date(task.completed_at), workspace.timezone) : dateInTimezone(new Date(), workspace.timezone);
  const { error } = await client.from("wins").insert({
    workspace_id: workspace.id, title: task.title, achieved_on: completedOn,
    life_area_id: goals?.[0]?.life_area_id ?? null, source: "task", source_id: task.id,
  });
  if (error?.code === "23505") return { ok: true, duplicate: true };
  if (error) return invalid("Task could not be added as a win.");
  revalidatePath("/app/wins");
  revalidatePath("/app/today");
  revalidatePath("/app/goals");
  return { ok: true };
}
