// Compiler-owned build configuration of the terminal page.
import { realpathSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const project = path.resolve(import.meta.dirname, "../..");

export default defineConfig({
  root: import.meta.dirname,
  base: process.env.LLMC_BASE ?? "/",
  cacheDir: path.join(project, ".llmc/vite"),
  build: { outDir: path.join(project, "dist"), emptyOutDir: true },
  server: { fs: { allow: [project, realpathSync(path.join(project, "node_modules"))] } },
});
