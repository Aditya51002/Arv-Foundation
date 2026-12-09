import fs from "node:fs";
import { defineConfig } from "@playwright/test";

const useSystemChrome =
  !process.env.CI && fs.existsSync("/usr/bin/google-chrome");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "on-first-retry",
    ...(useSystemChrome
      ? { launchOptions: { executablePath: "/usr/bin/google-chrome" } }
      : {}),
  },
  webServer: [
    {
      command: "node server/scripts/e2e-test-server.js",
      url: "http://127.0.0.1:5055/healthz",
      reuseExistingServer: !process.env.CI,
      timeout: 60 * 1000,
    },
    {
      command: "npx vite preview --host 127.0.0.1 --port 4173 --strictPort",
      url: "http://127.0.0.1:4173",
      reuseExistingServer: !process.env.CI,
      timeout: 30 * 1000,
    },
  ],
});
