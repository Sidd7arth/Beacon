import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const installed =
  process.platform === "win32" &&
  existsSync("C:/Program Files/Google/Chrome/Application/chrome.exe");
export default defineConfig({
  testDir: "tests/browser",
  workers: 1,
  timeout: 150000,
  retries: 0,
  reporter: "list",
  use: {
    browserName: "chromium",
    channel: installed ? "chrome" : undefined,
    ignoreHTTPSErrors: true,
    trace: "off",
    screenshot: "off",
    video: "off",
  },
});
