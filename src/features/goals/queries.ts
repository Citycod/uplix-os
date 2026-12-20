import { getCurrentWorkspace } from "@/features/identity/queries";

export async function getGoals() {
  const { client, workspace } = await getCurrentWorkspace();
  const [{ data: goals, error }, { data: areas, error: areaError }, { data: progress, error: progressError }, { data: activity, error: activityError }] = await Promise.all([
    client.from("goals").select("id, title, why, life_area_id, parent_goal_id, period_type, start_date, due_date, status, metric_type, target_value, current_value, unit").eq("workspace_id", workspace.id).order("due_date"),
    client.from("life_areas").select("id, name, color").eq("workspace_id", workspace.id).order("sort_order"),
    client.from("goal_progress").select("goal_id, progress_percent, item_count").eq("workspace_id", workspace.id),
    client.from("goal_activity").select("goal_id, last_activity_at, neglected").eq("workspace_id", workspace.id),
  ]);
  if (error || areaError || progressError || activityError) throw new Error("Goals could not be loaded.");
  return { goals: goals ?? [], areas: areas ?? [], progress: progress ?? [], activity: activity ?? [] };
}

export async function getGoalDetail(goalId: string) {
  const { client, workspace } = await getCurrentWorkspace();
  const [{ data: goal, error }, { data: milestones, error: milestonesError }, { data: links, error: linksError }, { data: children, error: childrenError }, { data: progress, error: progressError }, { data: allLinks, error: allLinksError }] = await Promise.all([
    client.from("goals").select("id, title, why, life_area_id, parent_goal_id, period_type, start_date, due_date, status, metric_type, target_value, current_value, unit").eq("workspace_id", workspace.id).eq("id", goalId).maybeSingle(),
    client.from("goal_milestones").select("id, title, due_date, status, completed_at").eq("workspace_id", workspace.id).eq("goal_id", goalId).order("due_date"),
    client.from("task_goal_links").select("task_id, tasks(id, title, notes, status, priority, due_date, completed_at)").eq("workspace_id", workspace.id).eq("goal_id", goalId),
    client.from("goals").select("id, title, period_type, due_date, status").eq("workspace_id", workspace.id).eq("parent_goal_id", goalId).order("due_date"),
    client.from("goal_progress").select("progress_percent, item_count").eq("workspace_id", workspace.id).eq("goal_id", goalId).maybeSingle(),
    client.from("task_goal_links").select("task_id, goal_id").eq("workspace_id", workspace.id),
  ]);
  if (error || milestonesError || linksError || childrenError || progressError || allLinksError) throw new Error("This goal could not be loaded.");
  return { goal, milestones: milestones ?? [], links: links ?? [], children: children ?? [], progress, allLinks: allLinks ?? [] };
}
