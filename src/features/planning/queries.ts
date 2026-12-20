import { getCurrentWorkspace } from "@/features/identity/queries";
import { addCalendarDays, dateInTimezone, monthGridStart, weekStart } from "./date-logic";

export async function getTodayBoard(now = new Date()) {
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(now, workspace.timezone);
  const [{ data: tasks, error }, { data: links, error: linksError }, { data: goals, error: goalsError }] = await Promise.all([
    client.from("tasks").select("id, title, notes, status, priority, due_date, roll_count, is_top3_for, completed_at")
      .eq("workspace_id", workspace.id).in("status", ["open", "completed"])
      .or(`due_date.lte.${today},is_top3_for.eq.${today}`).order("due_date", { nullsFirst: false }),
    client.from("task_goal_links").select("task_id, goal_id").eq("workspace_id", workspace.id),
    client.from("goals").select("id, title").eq("workspace_id", workspace.id).eq("status", "active").order("title"),
  ]);
  if (error || linksError || goalsError) throw new Error("Today’s tasks could not be loaded.");
  const goalsById = new Map((goals ?? []).map((goal) => [goal.id, goal.title]));
  const goalsByTask = new Map<string, string[]>();
  for (const link of links ?? []) {
    const title = goalsById.get(link.goal_id);
    if (!title) continue;
    goalsByTask.set(link.task_id, [...(goalsByTask.get(link.task_id) ?? []), title]);
  }
  const allTasks = (tasks ?? []).map((task) => ({ ...task, goalTitles: goalsByTask.get(task.id) ?? [] }));
  return {
    today, timezone: workspace.timezone,
    topThree: allTasks.filter((task) => task.is_top3_for === today && task.status === "open"),
    tasks: allTasks,
    goalOptions: goals ?? [],
  };
}

export async function getQuickAddData() {
  const { client, workspace } = await getCurrentWorkspace();
  const { data, error } = await client.from("goals").select("id, title").eq("workspace_id", workspace.id).eq("status", "active").order("title");
  if (error) throw new Error("Goal options could not be loaded.");
  return { day: dateInTimezone(new Date(), workspace.timezone), goals: data ?? [] };
}

export async function getPlannerBoard(view: "week" | "month", requestedDate: string | null) {
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(new Date(), workspace.timezone);
  const selected = requestedDate ?? today;
  const start = view === "week" ? weekStart(selected) : monthGridStart(selected);
  const days = Array.from({ length: view === "week" ? 7 : 42 }, (_, index) => addCalendarDays(start, index));
  const finish = days.at(-1) ?? start;
  const { data, error } = await client.from("tasks").select("id, title, status, due_date, priority")
    .eq("workspace_id", workspace.id).gte("due_date", start).lte("due_date", finish).neq("status", "cancelled").order("due_date");
  if (error) throw new Error("Planner tasks could not be loaded.");
  return { timezone: workspace.timezone, today, selected, start, finish, days, tasks: data ?? [] };
}
