import { defineConfig } from "@playwright/test";
import fs from "node:fs";

const env: Record<string, string> = {};
for (const line of fs.readFileSync(".env.test", "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2];
}

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["json", { outputFile: "test-results/e2e.json" }]],
  use: {
    baseURL: env.APP_URL,
    launchOptions: { executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: [
    { command: "npx tsx tests/mock-gateways/server.ts", port: 4010, env: { ...env }, reuseExistingServer: false },
    { command: "npx next start -p 3100", url: `${env.APP_URL}/robots.txt`, env: { ...env, NODE_ENV: "production" }, reuseExistingServer: false, timeout: 120_000 },
  ],
});
