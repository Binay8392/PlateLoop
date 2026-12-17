import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  use: {
    timezoneId: "UTC",
    baseURL: "http://127.0.0.1:4190",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4190",
    url: "http://127.0.0.1:4190",
    env: {
      VITE_SUPABASE_URL: "https://local-test.invalid",
      VITE_SUPABASE_ANON_KEY: "public-test-placeholder",
    },
  },
});
