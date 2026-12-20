import { createClient } from "@/lib/supabase/server";

export async function getCurrentWorkspace() {
  const client = await createClient();
  const { data: { user }, error: userError } = await client.auth.getUser();
  if (userError || !user) throw new Error("Please sign in to view your workspace.");

  const { data: membership, error: membershipError } = await client
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .single();
  if (membershipError || !membership) throw new Error("Your workspace could not be loaded.");

  const { data: workspace, error: workspaceError } = await client
    .from("workspaces")
    .select("id, name, timezone, default_currency")
    .eq("id", membership.workspace_id)
    .single();
  if (workspaceError || !workspace) throw new Error("Your workspace could not be loaded.");

  return { client, user, workspace };
}

export async function getCurrentLifeAreas() {
  const { client, workspace } = await getCurrentWorkspace();
  const { data, error } = await client
    .from("life_areas")
    .select("id, key, name, color, is_private, sort_order")
    .eq("workspace_id", workspace.id)
    .order("sort_order");
  if (error) throw new Error("Your life areas could not be loaded.");
  return { workspace, areas: data ?? [] };
}
