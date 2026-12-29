import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { dateInTimezone } from "@/features/planning/date-logic";
import { sendWebPush } from "@/features/notifications/web-push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: Request, secret: string): boolean {
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const expectedBytes = Buffer.from(secret);
  const suppliedBytes = Buffer.from(supplied);
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || !isAuthorized(request, secret)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let admin: ReturnType<typeof createAdminClient>;
  try { admin = createAdminClient(); } catch { return Response.json({ error: "Push service is not configured." }, { status: 503 }); }

  const { data: subscriptions, error: subscriptionsError } = await admin.from("push_subscriptions")
    .select("id,workspace_id,endpoint,p256dh,auth,last_daily_reminder_on");
  if (subscriptionsError) return Response.json({ error: "Push subscriptions could not be loaded." }, { status: 500 });
  const workspaceIds = [...new Set((subscriptions ?? []).map((subscription) => subscription.workspace_id))];
  if (workspaceIds.length === 0) return Response.json({ sent: 0, removed: 0 });
  const { data: workspaces, error: workspacesError } = await admin.from("workspaces").select("id,timezone").in("id", workspaceIds);
  if (workspacesError) return Response.json({ error: "Workspace timezones could not be loaded." }, { status: 500 });
  const timezones = new Map((workspaces ?? []).map((workspace) => [workspace.id, workspace.timezone]));
  let sent = 0;
  let removed = 0;
  let failed = 0;

  for (const subscription of subscriptions ?? []) {
    const timezone = timezones.get(subscription.workspace_id);
    if (!timezone) continue;
    const today = dateInTimezone(new Date(), timezone);
    if (subscription.last_daily_reminder_on === today) continue;
    try {
      const response = await sendWebPush(subscription, JSON.stringify({
        title: "Your daily check-in is ready",
        body: "Open UPLIX to choose what matters today.",
        url: "/app/today",
      }));
      if (response.status === 404 || response.status === 410) {
        await admin.from("push_subscriptions").delete().eq("id", subscription.id);
        removed += 1;
      } else if (response.ok) {
        await admin.from("push_subscriptions").update({ last_daily_reminder_on: today }).eq("id", subscription.id);
        sent += 1;
      } else {
        failed += 1;
      }
    } catch {
      failed += 1;
    }
  }
  return Response.json({ sent, removed, failed });
}
