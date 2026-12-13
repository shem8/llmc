// Compiler-owned build configuration.
import react from "@vitejs/plugin-react";
import { readFileSync, realpathSync, unwatchFile, watchFile } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const project = path.resolve(import.meta.dirname, "../..");
const generated = path.join(project, "{{generated_dir}}");
const manifest = path.join(project, ".llmc/manifest.json");

// LLMC replaces the generated directory as a whole, which file watchers do not
// report reliably. The manifest, written last, says which artifacts changed.
const publishedChanges = {
  name: "llmc-published-changes",
  configureServer(server) {
    const read = () =>
      Object.fromEntries(
        Object.values(JSON.parse(readFileSync(manifest, "utf8")).modules).map((m) => [m.output, m.artifactHash]),
      );
    let before = read();
    server.watcher.unwatch(generated);
    const update = () => {
      let after;
      try {
        after = read();
      } catch {
        return;
      }
      for (const output of new Set([...Object.keys(before), ...Object.keys(after)])) {
        if (before[output] === after[output]) continue;
        const event = !(output in after) ? "unlink" : output in before ? "change" : "add";
        server.watcher.emit(event, path.join(generated, output));
      }
      before = after;
    };
    watchFile(manifest, { interval: 200 }, update);
    server.httpServer?.once("close", () => unwatchFile(manifest, update));
  },
};

export default defineConfig({
  root: import.meta.dirname,
  base: process.env.LLMC_BASE ?? "/",
  cacheDir: path.join(project, ".llmc/vite"),
  plugins: [react(), publishedChanges],
  build: { outDir: path.join(project, "dist"), emptyOutDir: true },
  server: { fs: { allow: [project, realpathSync(path.join(project, "node_modules"))] } },
});
