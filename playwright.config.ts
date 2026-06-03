import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";
const shouldStartLocalServer = !process.env.E2E_BASE_URL;

export default defineConfig({
  expect: {
    timeout: 10_000
  },
  fullyParallel: true,
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"] }
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 5"] }
    }
  ],
  reporter: [["list"], ["html", { open: "never" }]],
  testDir: "./e2e",
  use: {
    baseURL,
    trace: "retain-on-failure"
  },
  webServer: shouldStartLocalServer
    ? {
        command: "npm run dev",
        env: {
          NEXT_PUBLIC_SUPABASE_ANON_KEY:
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
            "local-placeholder-anon-key",
          NEXT_PUBLIC_SUPABASE_URL:
            process.env.NEXT_PUBLIC_SUPABASE_URL ??
            "https://example.supabase.co"
        },
        reuseExistingServer: true,
        timeout: 120_000,
        url: baseURL
      }
    : undefined
});
