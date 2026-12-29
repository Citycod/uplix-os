"use server";

import { revalidatePath } from "next/cache";
import { getCurrentWorkspace } from "@/features/identity/queries";
import { pushSubscriptionSchema, removePushSubscriptionSchema } from "./schemas";

type ActionResult = { ok: true } | { ok: false; error: string };

export async function savePushSubscription(input: unknown): Promise<ActionResult> {
  const parsed = pushSubscriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "This device could not be registered for reminders." };
  const { client, user, workspace } = await getCurrentWorkspace();
  const { error } = await client.from("push_subscriptions").upsert({
    workspace_id: workspace.id,
    user_id: user.id,
    ...parsed.data,
  }, { onConflict: "workspace_id,user_id,endpoint" });
  if (error) return { ok: false, error: "Reminders could not be enabled. Try again." };
  revalidatePath("/app/settings");
  return { ok: true };
}

export async function removePushSubscription(input: unknown): Promise<ActionResult> {
  const parsed = removePushSubscriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "This device could not be removed." };
  const { client, user, workspace } = await getCurrentWorkspace();
  const { error } = await client.from("push_subscriptions").delete()
    .eq("workspace_id", workspace.id).eq("user_id", user.id).eq("endpoint", parsed.data.endpoint);
  if (error) return { ok: false, error: "Reminders could not be disabled. Try again." };
  revalidatePath("/app/settings");
  return { ok: true };
}
