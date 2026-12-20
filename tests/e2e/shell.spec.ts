import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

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

test("the desktop sidebar collapses accessibly and the workspace stays responsive", async ({ page }) => {
  test.skip(!process.env.E2E_LOCAL_SUPABASE, "Requires the local Supabase stack and Mailpit.");

  const email = `shell-${Date.now()}@example.test`;
  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Shell Test User");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill("TestPassword123!");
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

  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/app/goals");
  const periodFilter = page.getByRole("combobox", { name: "Show period" });
  await periodFilter.selectOption("quarter");
  await expect(page).toHaveURL(/\/app\/goals\?period=quarter$/);
  await periodFilter.selectOption("all");
  await expect(page).toHaveURL(/\/app\/goals\?period=all$/);

  const screenshotDir = join(process.cwd(), "test-results", "app-shell-polish");
  await mkdir(screenshotDir, { recursive: true });
  const desktopWidths = [1920, 1280, 1024];

  async function expectNoHorizontalScroll() {
    const scrolls = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(scrolls, `horizontal scroll at ${page.url()}`).toBe(false);
  }

  async function expectSidebarGeometry(collapsed: boolean) {
    await expect.poll(() => page.locator("#workspace-sidebar").evaluate((sidebar) => sidebar.getBoundingClientRect().width)).toBe(collapsed ? 72 : 252);
    const geometry = await page.locator("#workspace-sidebar").evaluate((sidebar) => {
      const box = sidebar.getBoundingClientRect();
      const links = [...sidebar.querySelectorAll<HTMLAnchorElement>(".side-nav-link")];
      const iconLefts = links.map((link) => link.querySelector(".nav-icon-slot")?.getBoundingClientRect().left ?? -1);
      return {
        width: box.width,
        linksStayInside: links.every((link) => {
          const rect = link.getBoundingClientRect();
          return rect.left >= box.left && rect.right <= box.right;
        }),
        iconColumnAligned: iconLefts.every((left) => left === iconLefts[0]),
      };
    });
    expect(geometry.width).toBe(collapsed ? 72 : 252);
    expect(geometry.linksStayInside).toBe(true);
    expect(geometry.iconColumnAligned).toBe(true);
  }

  for (const route of ["/app/goals", "/app/today"]) {
    for (const width of desktopWidths) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate(() => { document.cookie = "uplix-sidebar=expanded; Path=/"; });
      await page.goto(route);
      await expect(page.getByRole("heading", { name: route === "/app/goals" ? "Goals." : "Today." })).toBeVisible();
      await expect(page.locator("#workspace-sidebar")).toBeVisible();
      await expect(page.getByRole("button", { name: "Collapse sidebar" })).toHaveAttribute("aria-expanded", "true");
      if (route === "/app/goals") {
        await expect(page.locator("#workspace-sidebar .side-nav-link.is-active")).toHaveAttribute("aria-current", "page");
        await expect(page.getByText("M2 · GOALS & TASKS", { exact: true })).toHaveCount(0);
        await expect(page.getByText("FOUNDATION", { exact: true })).toHaveCount(0);
      }
      await expectSidebarGeometry(false);
      await expectNoHorizontalScroll();
      await page.screenshot({ path: join(screenshotDir, `${route.split("/").at(-1)}-${width}-expanded.png`) });

      await page.getByRole("button", { name: "Collapse sidebar" }).click();
      await expect(page.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute("aria-expanded", "false");
      const goalsLink = page.getByRole("link", { name: "Goals", exact: true });
      await expect(goalsLink).toBeAttached();
      const hiddenLabelStyle = await goalsLink.locator(".nav-label").evaluate((label) => {
        const style = getComputedStyle(label);
        return { position: style.position, width: style.width, height: style.height, clip: style.clip };
      });
      expect(hiddenLabelStyle).toMatchObject({ position: "absolute", width: "1px", height: "1px" });
      expect(hiddenLabelStyle.clip).not.toBe("auto");
      await expectSidebarGeometry(true);
      await expectNoHorizontalScroll();
      await page.screenshot({ path: join(screenshotDir, `${route.split("/").at(-1)}-${width}-collapsed.png`) });

      await page.reload();
      await expect(page.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute("aria-expanded", "false");
      await goalsLink.hover();
      await expect.poll(() => goalsLink.evaluate((link) => getComputedStyle(link, "::after").opacity)).toBe("1");
      await page.locator(".page-heading, .today-heading").first().click({ position: { x: 10, y: 10 } });
      await page.keyboard.press("Tab");
      await goalsLink.focus();
      await expect(goalsLink).toBeFocused();
      await expect.poll(() => goalsLink.evaluate((link) => link.matches(":focus-visible"))).toBe(true);
      await expect.poll(() => goalsLink.evaluate((link) => getComputedStyle(link, "::after").opacity)).toBe("1");
      await expectNoHorizontalScroll();
    }
  }

  for (const width of [900, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ["/app/goals", "/app/today"]) {
      await page.evaluate(() => { document.cookie = "uplix-sidebar=expanded; Path=/"; });
      await page.goto(route);
      await expect(page.getByRole("heading", { name: route === "/app/goals" ? "Goals." : "Today." })).toBeVisible();
      await expect(page.locator("#workspace-sidebar")).toBeHidden();
      await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
      await expectNoHorizontalScroll();
      if (width === 390) await page.screenshot({ path: join(screenshotDir, `${route.split("/").at(-1)}-390-mobile.png`) });
    }
  }
});
