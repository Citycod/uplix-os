import { expect, test } from "@playwright/test";

test("private pages redirect to sign in and the shell is mobile ready", async ({ page }) => {
  await page.goto("/app/today");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

test("the PWA caches only its offline shell", async ({ page }) => {
  await page.goto("/login");
  const manifest = await page.request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  expect((await manifest.json()).display).toBe("standalone");
  const cached = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const keys = await caches.keys();
    const urls = await Promise.all(keys.map(async (key) => {
      const cache = await caches.open(key);
      return (await cache.keys()).map((request) => new URL(request.url).pathname);
    }));
    return urls.flat();
  });
  expect(cached).toEqual(["/offline.html"]);
});
