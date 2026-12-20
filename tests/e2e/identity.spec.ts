import { expect, test } from "@playwright/test";

test.skip(!process.env.E2E_LOCAL_SUPABASE, "Requires the local Supabase stack and Mailpit.");

test("signup confirms a private workspace, opens Today, and saves settings", async ({ page }) => {
  const email = `m1-${Date.now()}@example.test`;
  const password = "TestPassword123!";

  await page.goto("/signup");
  await page.getByLabel("Full name").fill("M1 Test User");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/check-email$/);

  let confirmation = "";
  for (let attempt = 0; attempt < 20 && !confirmation; attempt++) {
    const listing = await fetch("http://127.0.0.1:54324/api/v1/messages");
    const data = await listing.json() as { messages: Array<{ ID: string; To: Array<{ Address: string }> }> };
    const found = data.messages.find((message) => message.To.some((recipient) => recipient.Address === email));
    if (found) {
      const detail = await fetch(`http://127.0.0.1:54324/api/v1/message/${found.ID}`);
      const message = await detail.json() as { Text: string };
      confirmation = message.Text.match(/https?:\/\/[^\s]+/)?.[0] ?? "";
    }
    if (!confirmation) await new Promise((resolve) => setTimeout(resolve, 500));
  }
  expect(confirmation).toBeTruthy();
  await page.goto(confirmation);
  await expect(page).toHaveURL(/\/app\/today$/);
  await expect(page.getByRole("heading", { name: "Today." })).toBeVisible();

  await page.goto("/app/settings");
  await page.getByLabel("Workspace name").fill("");
  await page.getByLabel("Workspace name").fill("Growth Space");
  await page.getByLabel("Timezone").selectOption("UTC");
  await page.getByLabel("Default currency").selectOption("USD");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/app\/today$/);
  await page.goto("/app/settings");
  await expect(page.getByLabel("Workspace name")).toHaveValue("Growth Space");
  await expect(page.getByLabel("Timezone")).toHaveValue("UTC");
  await expect(page.getByLabel("Default currency")).toHaveValue("USD");
});
