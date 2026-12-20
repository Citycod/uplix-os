import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL: "http://127.0.0.1:3000", channel: "chromium" },
  webServer: {
    command: "node ./node_modules/next/dist/bin/next start --hostname 127.0.0.1",
    url: "http://127.0.0.1:3000/app/today",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
