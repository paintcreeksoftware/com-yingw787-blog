import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4321";

export default defineConfig({
  testDir: "./tests",
  outputDir: "node_modules/.cache/playwright",
  use: { baseURL },
  webServer: {
    command: "pnpm dev --host 127.0.0.1 --port 4321",
    url: baseURL,
    timeout: 120_000,
  },
});
