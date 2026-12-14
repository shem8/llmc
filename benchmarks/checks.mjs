// Runs the independent behavioral checks against the first-attempt output of
// the fixtures (written by `llmc-bench --experiments correctness`). Rejected
// modules are replaced by stubs that throw, so their checks fail.
//
//   node benchmarks/checks.mjs
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const fixtures = path.join(import.meta.dirname, "fixtures");
const toolchain = path.resolve(import.meta.dirname, "../target-toolchains/react");
const work = path.join(fixtures, ".llmc/checks");
fs.rmSync(work, { recursive: true, force: true });
fs.cpSync(path.join(fixtures, ".llmc/bench-tree"), path.join(work, "generated"), { recursive: true });
fs.cpSync(path.join(fixtures, "checks"), path.join(work, "checks"), { recursive: true });
fs.symlinkSync(path.join(toolchain, "node_modules"), path.join(work, "node_modules"));

for (const test of fs.readdirSync(path.join(work, "checks"))) {
  const text = fs.readFileSync(path.join(work, "checks", test), "utf8");
  for (const [, names, module] of text.matchAll(/import \{([^}]+)\} from "@generated\/([^"]+)"/g)) {
    const base = path.join(work, "generated", module);
    if ([".ts", ".tsx"].some((e) => fs.existsSync(base + e))) continue;
    fs.mkdirSync(path.dirname(base), { recursive: true });
    fs.writeFileSync(`${base}.ts`, names.split(",").map((n) => `export const ${n.trim()} = () => { throw new Error("rejected by the compiler"); };\n`).join(""));
  }
}
fs.writeFileSync(path.join(work, "vitest.config.mjs"), `export default {
  resolve: { alias: { "@generated": ${JSON.stringify(path.join(work, "generated"))} } },
  test: { environment: "jsdom", globals: true, include: ["checks/**/*.test.ts*", "generated/tests/**/*.test.ts*"] },
};\n`);
const out = path.join(work, "report.json");
spawnSync(process.execPath, [path.join(toolchain, "node_modules/vitest/vitest.mjs"), "run", "--reporter=json", `--outputFile=${out}`], { cwd: work, stdio: "inherit" });

const modules = {};
for (const file of JSON.parse(fs.readFileSync(out, "utf8")).testResults) {
  const own = path.relative(work, file.name).startsWith("generated");
  if (file.assertionResults.length === 0) throw new Error(`${file.name}: ${file.message}`);
  for (const t of file.assertionResults) {
    const id = own ? `generated ${path.basename(file.name)}` : t.ancestorTitles[0];
    const m = (modules[id] ??= { passed: 0, failed: [] });
    if (t.status === "passed") m.passed++;
    else m.failed.push({ check: t.title, message: t.failureMessages[0]?.split("\n")[0] });
  }
}
const ids = Object.keys(modules);
const summary = { modules: ids.length, correct: ids.filter((i) => modules[i].failed.length === 0).length, results: modules };
fs.writeFileSync(path.join(import.meta.dirname, "results/behavior.json"), JSON.stringify(summary, null, 2) + "\n");
for (const i of ids) console.log(`${modules[i].failed.length ? "FAIL" : "pass"}  ${i}${modules[i].failed.map((f) => `\n        ${f.check}: ${f.message}`).join("")}`);
console.log(`${summary.correct} of ${summary.modules} modules pass every check`);
