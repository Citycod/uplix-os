"use server";

import { revalidatePath } from "next/cache";
import { getCurrentWorkspace } from "@/features/identity/queries";
import { weeklyReviewSchema, type WeeklyReviewInput } from "./schemas";

type ActionResult = { ok: true; taskCount: number } | { ok: false; error: string };
const invalid = (error: string): ActionResult => ({ ok: false, error });

export async function saveWeeklyReview(input: WeeklyReviewInput): Promise<ActionResult> {
  const parsed = weeklyReviewSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check the review details.");
  const { client, workspace } = await getCurrentWorkspace();
  const value = parsed.data;
  const areaIds = [...new Set(value.priorities.map((priority) => priority.lifeAreaId))];
  if (areaIds.length) {
    const { data: areas, error } = await client.from("life_areas").select("id").eq("workspace_id", workspace.id).in("id", areaIds);
    if (error || areas?.length !== areaIds.length) return invalid("Choose life areas from your workspace.");
  }
  const { data: reviewId, error: reviewError } = await client.rpc("save_weekly_review", {
    p_week_start: value.weekStart, p_went_well: value.wentWell, p_avoided: value.avoided, p_change_next: value.changeNext,
  });
  if (reviewError || !reviewId) return invalid("Review could not be saved. It may be locked after the following week.");
  const { data: existing, error: existingError } = await client.from("weekly_review_priorities")
    .select("id,life_area_id,sort_order,task_id").eq("workspace_id", workspace.id).eq("review_id", reviewId);
  if (existingError) return invalid("Review saved, but its priorities could not be loaded.");
  const oldBySlot = new Map((existing ?? []).map((priority) => [`${priority.life_area_id}:${priority.sort_order}`, priority]));
  const retained = new Set<string>();
  for (const priority of value.priorities) {
    const key = `${priority.lifeAreaId}:${priority.sortOrder}`;
    const old = oldBySlot.get(key);
    const row = { title: priority.title, due_date: priority.dueDate || null };
    if (old) {
      const { error } = await client.from("weekly_review_priorities").update(row).eq("workspace_id", workspace.id).eq("id", old.id);
      if (error) return invalid("Review saved, but a priority could not be updated.");
      if (old.task_id) {
        const { error: taskError } = await client.from("tasks").update(row).eq("workspace_id", workspace.id).eq("id", old.task_id);
        if (taskError) return invalid("Review saved, but its linked task could not be updated.");
      }
      retained.add(old.id);
    } else {
      const { data, error } = await client.from("weekly_review_priorities").insert({
        workspace_id: workspace.id, review_id: reviewId, life_area_id: priority.lifeAreaId, sort_order: priority.sortOrder, ...row,
      }).select("id").single();
      if (error || !data) return invalid("Review saved, but a priority could not be added.");
      retained.add(data.id);
    }
  }
  const removed = (existing ?? []).filter((priority) => !retained.has(priority.id)).map((priority) => priority.id);
  if (removed.length) {
    const { error } = await client.from("weekly_review_priorities").delete().eq("workspace_id", workspace.id).in("id", removed);
    if (error) return invalid("Review saved, but removed priorities could not be cleared.");
  }
  const { data: taskCount, error: taskError } = await client.rpc("create_weekly_priority_tasks", { p_review_id: reviewId });
  if (taskError) return invalid("Review saved, but its priorities could not become tasks.");
  revalidatePath("/app/review");
  revalidatePath("/app/dashboard");
  revalidatePath("/app/today");
  revalidatePath("/app/planner");
  return { ok: true, taskCount: taskCount ?? 0 };
}
