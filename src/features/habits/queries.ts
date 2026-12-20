import { getCurrentWorkspace } from "@/features/identity/queries";
import { addCalendarDays, dateInTimezone, habitIsDue, heatmapDates, localHour } from "./date-logic";

export async function getHabitsPageData(now = new Date()) {
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(now, workspace.timezone);
  const from = addCalendarDays(today, -83);
  const [{ data: habits, error }, { data: areas, error: areasError }, { data: streaks, error: streaksError }, { data: logs, error: logsError }] = await Promise.all([
    client.from("habits").select("id,name,life_area_id,schedule_type,weekdays,target_per_week,is_private,active,sort_order").eq("workspace_id", workspace.id).order("sort_order").order("name"),
    client.from("life_areas").select("id,name,color,is_private,sort_order").eq("workspace_id", workspace.id).order("sort_order"),
    client.from("habit_streaks").select("habit_id,current_streak,longest_streak,week_done,week_target").eq("workspace_id", workspace.id),
    client.from("habit_logs").select("habit_id,log_date,done").eq("workspace_id", workspace.id).gte("log_date", from).lte("log_date", today),
  ]);
  if (error || areasError || streaksError || logsError) throw new Error("Habits could not be loaded.");
  const streakById = new Map((streaks ?? []).map((streak) => [streak.habit_id, streak]));
  const areaById = new Map((areas ?? []).map((area) => [area.id, area]));
  const enriched = (habits ?? []).map((habit) => ({
    ...habit,
    area: areaById.get(habit.life_area_id) ?? null,
    streak: streakById.get(habit.id) ?? { current_streak: 0, longest_streak: 0, week_done: 0, week_target: 0 },
  }));
  const heatmap = new Map<string, boolean>();
  for (const log of logs ?? []) heatmap.set(`${log.habit_id}:${log.log_date}`, log.done);
  return { today, areas: areas ?? [], habits: enriched, heatmapDates: heatmapDates(today), heatmap };
}

export async function getTodayHabitData(now = new Date()) {
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(now, workspace.timezone);
  const [{ data: habits, error }, { data: logs, error: logsError }, { data: streaks, error: streaksError }] = await Promise.all([
    client.from("habits").select("id,name,life_area_id,schedule_type,weekdays,target_per_week,is_private,active,sort_order").eq("workspace_id", workspace.id).eq("active", true).order("sort_order").order("name"),
    client.from("habit_logs").select("habit_id,done").eq("workspace_id", workspace.id).eq("log_date", today),
    client.from("habit_streaks").select("habit_id,current_streak,longest_streak,week_done,week_target").eq("workspace_id", workspace.id),
  ]);
  if (error || logsError || streaksError) throw new Error("Today’s habits could not be loaded.");
  const logById = new Map((logs ?? []).map((log) => [log.habit_id, log.done]));
  const streakById = new Map((streaks ?? []).map((streak) => [streak.habit_id, streak]));
  return {
    today,
    habits: (habits ?? []).map((habit) => {
      const streak = streakById.get(habit.id) ?? { current_streak: 0, longest_streak: 0, week_done: 0, week_target: 0 };
      return { ...habit, streak, done: logById.get(habit.id) ?? false, due: habitIsDue({ ...habit, week_done: streak.week_done ?? 0, week_target: streak.week_target ?? 0 }, today) };
    }).filter((habit) => habit.due),
  };
}

export async function getTodayReflection(now = new Date()) {
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(now, workspace.timezone);
  const { data, error } = await client.from("daily_entries").select("id,entry_date,did,carries_over,win,mood")
    .eq("workspace_id", workspace.id).eq("entry_date", today).maybeSingle();
  if (error) throw new Error("Today’s reflection could not be loaded.");
  return { today, availableByTime: localHour(now, workspace.timezone) >= 18, entry: data };
}

export async function getWinsPageData() {
  const { client, workspace } = await getCurrentWorkspace();
  const today = dateInTimezone(new Date(), workspace.timezone);
  const [{ data: wins, error }, { data: areas, error: areasError }] = await Promise.all([
    client.from("wins").select("id,title,life_area_id,achieved_on,source,source_id,created_at").eq("workspace_id", workspace.id).order("achieved_on", { ascending: false }).order("created_at", { ascending: false }),
    client.from("life_areas").select("id,name,color").eq("workspace_id", workspace.id).order("sort_order"),
  ]);
  if (error || areasError) throw new Error("Wins could not be loaded.");
  const areaById = new Map((areas ?? []).map((area) => [area.id, area]));
  return { today, wins: (wins ?? []).map((win) => ({ ...win, area: win.life_area_id ? areaById.get(win.life_area_id) ?? null : null })), areas: areas ?? [] };
}
