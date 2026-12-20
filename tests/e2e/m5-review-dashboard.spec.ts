import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

test.skip(!process.env.E2E_LOCAL_SUPABASE || !process.env.SUPABASE_SERVICE_ROLE_KEY, "Requires local Supabase with the service role key.");

test("weekly review saves priorities and dashboard loads on a throttled phone", async ({ page }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("Local Supabase test configuration is missing.");
  const email = `m5-${Date.now()}@example.test`;
  const password = "M5LocalTestPassword123!";
  const admin = createClient<Database>(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: created, error: createError } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "M5 Browser Test" } });
  if (createError || !created.user) throw new Error("Could not create the local M5 test user.");

  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/app\/today$/);

    await page.goto("/app/review");
    await expect(page.getByRole("heading", { name: "Weekly review." })).toBeVisible();
    await page.getByRole("button", { name: "Reflect on the week" }).click();
    await page.getByRole("button", { name: "Choose next week’s priorities" }).click();
    await page.getByRole("button", { name: "Add a priority" }).first().click();
    await page.locator(".review-priority-row input").first().fill("Ship the next milestone");
    await page.getByRole("button", { name: "Complete review" }).click();
    await expect(page.getByText("Review saved.", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Next week’s focus" })).toBeVisible();

    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1_572_864, uploadThroughput: 768_000, connectionType: "cellular3g" });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const startedAt = Date.now();
    await page.goto("/app/dashboard", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Dashboard." })).toBeVisible();
    const elapsed = Date.now() - startedAt;
    console.info(`M5 dashboard mobile throttled navigation: ${elapsed}ms`);
    expect(elapsed).toBeLessThan(1000);
    await expect(page.getByRole("heading", { name: "Balance by area" })).toBeVisible();
    await expect(page.getByText("No completed tasks or habit check-ins this week yet.")).toBeVisible();
  } finally {
    await admin.auth.admin.deleteUser(created.user.id);
  }
});
