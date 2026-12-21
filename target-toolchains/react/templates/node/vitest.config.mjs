// Compiler-owned test configuration.
import path from "node:path";
import { defineConfig } from "vitest/config";

const project = path.resolve(import.meta.dirname, "../..");

export default defineConfig({
  root: project,
  cacheDir: path.join(project, ".llmc/vitest"),
  test: {
    environment: "node",
    include: ["{{generated_dir}}/**/*.test.ts", "tests/acceptance/**/*.test.ts"],
  },
});
