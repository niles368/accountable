import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  reporter: "list",
  // The web server (uvicorn backend + vite frontend) is started by this script
  // itself, using an e2e-only SQLite database so the user's data is never touched.
  webServer: {
    command:
      "bash -c 'export ACCOUNTABLE_DATABASE_URL=./e2e-db/accountable.db; uv run uvicorn backend.app.main:app --port 8000 & cd frontend && npm run dev'",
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
