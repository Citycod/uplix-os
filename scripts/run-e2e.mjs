import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const port = 3000;
const baseURL = `http://localhost:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  stdio: "inherit",
});

async function waitForServer() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error("The Next.js server exited before the browser test started.");
    try {
      const response = await fetch(`${baseURL}/app/today`, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await delay(300);
  }
  throw new Error("The Next.js server did not start within 30 seconds.");
}

async function runPlaywright() {
  const runner = spawn(process.execPath, ["node_modules/@playwright/test/cli.js", "test"], {
    stdio: "inherit",
    env: { ...process.env, E2E_BASE_URL: baseURL },
  });
  return await new Promise((resolve, reject) => {
    runner.once("error", reject);
    runner.once("exit", (code) => resolve(code ?? 1));
  });
}

let exitCode = 1;
try {
  await waitForServer();
  exitCode = await runPlaywright();
} catch (error) {
  console.error(error);
} finally {
  server.kill();
}

process.exitCode = exitCode;
