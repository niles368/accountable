import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  reporter: "list",
  // Start backend + frontend for e2e, using an e2e-only SQLite database so the
  // user's data is never touched. Both servers are started by e2e-start.sh,
  // which waits for ports 8000 and 5173 to be ready before returning.
  webServer: {
    command: "bash e2e-start.sh",
    port: 5173,
    timeout: 120000,
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: devices["Desktop Chrome"],
    },
  ],
});
