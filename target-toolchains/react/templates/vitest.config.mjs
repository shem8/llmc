// Compiler-owned test configuration.
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vitest/config";

const project = path.resolve(import.meta.dirname, "../..");
const generated = path.join(project, "{{generated_dir}}");

export default defineConfig({
  root: project,
  cacheDir: path.join(project, ".llmc/vitest"),
  plugins: [react()],
  resolve: { alias: { "@generated": generated } },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["{{generated_dir}}/**/*.test.{ts,tsx}", "tests/acceptance/**/*.test.{ts,tsx}"],
    css: { modules: { classNameStrategy: "non-scoped" } },
  },
});
