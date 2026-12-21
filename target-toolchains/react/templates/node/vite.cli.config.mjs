// Compiler-owned build configuration of the command-line program.
import path from "node:path";
import { defineConfig } from "vite";

const project = path.resolve(import.meta.dirname, "../..");

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: path.join(project, ".llmc/vite"),
  logLevel: "warn",
  build: {
    ssr: path.join(import.meta.dirname, "cli.ts"),
    outDir: path.join(project, "dist"),
    emptyOutDir: false,
    target: "node22",
    rollupOptions: { output: { entryFileNames: "cli.mjs" } },
  },
});
