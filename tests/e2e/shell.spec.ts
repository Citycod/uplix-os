import { expect, test } from "@playwright/test";

test("the foundation shell works on desktop and mobile", async ({ page }) => {
  await page.goto("/app/today");
  await expect(page.getByRole("heading", { name: "Today." })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Goals" }).click();
  await expect(page.getByRole("heading", { name: "Goals." })).toBeVisible();
});
