// Compiler-owned browser test configuration. Tests the production build.
import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const project = path.resolve(import.meta.dirname, "../..");
const port = 4187;

export default defineConfig({
  testDir: path.join(project, "tests/acceptance"),
  testMatch: "**/*.spec.ts",
  outputDir: path.join(project, ".llmc/test-results"),
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}`, trace: "off" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `node "${path.join(project, "node_modules/vite/bin/vite.js")}" preview --config "${path.join(import.meta.dirname, "vite.config.mjs")}" --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
  },
});
