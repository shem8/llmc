// Incremental regression scenarios on a copy of the task manager, with a live
// model. Each step edits specifications, compiles incrementally and checks
// exactly which modules were sent to the model. At the end, the incremental
// tree is compared with a cache-free clean build of the same sources.
//
//   node benchmarks/scenarios.mjs [path to llmc] [base url]
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const repo = path.resolve(import.meta.dirname, "..");
const llmc = path.resolve(process.argv[2] ?? path.join(repo, "target/release/llmc"));
const url = process.argv[3] ?? "http://localhost:11434";
const work = path.join(repo, "examples/.scenarios");
fs.rmSync(work, { recursive: true, force: true });
fs.cpSync(path.join(repo, "examples/task-manager"), work, {
  recursive: true,
  filter: (f) => !/\/(node_modules|dist|recordings|tests|generated|logs|host|staging|vite|vitest|test-results)$/.test(f) || f.includes("/spec/"),
});

const file = (m) => path.join(work, "spec", `${m}.md`);
const read = (m) => fs.readFileSync(file(m), "utf8");
const edit = (m, from, to) => {
  const text = read(m);
  if (!text.includes(from)) throw new Error(`${m}: "${from}" not found`);
  fs.writeFileSync(file(m), text.replace(from, to));
};
const run = (...args) => {
  const r = spawnSync(llmc, ["-p", work, "--base-url", url, ...args], { encoding: "utf8" });
  return { ok: r.status === 0, out: r.stdout + r.stderr };
};
const compile = (...args) => {
  const r = run("compile", ...args);
  const log = JSON.parse(fs.readFileSync(path.join(work, ".llmc/logs/last-compile.json"), "utf8"));
  return { ...r, log, sent: log.modules.filter((m) => ["compiled", "failed"].includes(m.action)).map((m) => m.module).sort() };
};
const artifacts = (log) => new Map(log.modules.map((m) => [m.module, m.artifact_hash]));

const results = [];
const original = artifacts(compile().log);
let previous = new Map(original);
// `restored` modules return to their first version, which must come from the
// cache with its original bytes. Every other module that is not sent to the
// model must keep the bytes it had before the edit.
function scenario(name, change, expected, { restored = [] } = {}) {
  change();
  const r = compile();
  const now = artifacts(r.log);
  const missing = expected.filter((m) => !r.sent.includes(m));
  const extra = r.sent.filter((m) => !expected.includes(m));
  const before = (m) => (restored.includes(m) ? original : previous).get(m);
  const skipped = r.log.modules.filter((m) => m.action === "skipped").map((m) => m.module);
  const rejected = r.log.modules.filter((m) => m.action === "failed").map((m) => m.module);
  const disturbed = [...now.keys()].filter((m) => before(m) && !r.sent.includes(m) && !skipped.includes(m) && before(m) !== now.get(m));
  const pass = r.ok && missing.length === 0 && extra.length === 0 && disturbed.length === 0;
  results.push({ name, pass, rejected, skipped, requests: r.log.inference_requests, total: r.log.modules.length, sent: r.sent, disturbed, tree: r.log.tree_hash });
  console.log(`${pass ? "pass" : "FAIL"}  ${name}: ${r.log.inference_requests} of ${r.log.modules.length} modules sent: ${r.sent.join(", ") || "none"}`);
  if (!pass) console.log({ missing, extra, disturbed }, r.ok ? "" : r.out);
  // A failed compile keeps the old tree, but the modules it accepted are cached
  // and the next compile installs them without another request.
  if (r.ok) previous = now;
  else for (const m of r.log.modules) if (m.action === "compiled") previous.set(m.module, m.artifact_hash);
}
function rejected(name, change, code) {
  change();
  const r = run("compile");
  const pass = !r.ok && r.out.includes(code);
  results.push({ name, pass, requests: 0, diagnostic: code });
  console.log(`${pass ? "pass" : "FAIL"}  ${name}: ${code}`);
}

const app = read("app"), card = read("styles/task-card");
scenario("No change", () => {}, []);
scenario("Button color", () => edit("styles/button", "- primary: primary background", "- primary: success background"), ["styles/button"]);
scenario("Task card radius", () => edit("styles/task-card", "8px border radius", "16px border radius"), ["styles/task-card"]);
scenario("Component internal layout",
  () => edit("components/statistics-card", "- A paragraph with the label class that shows the label.\n- A paragraph with the value class that shows the value.", "- First a paragraph with the value class that shows the value.\n- Then a paragraph with the label class that shows the label."),
  ["components/statistics-card"]);
scenario("Private function behavior", () => edit("functions/calculate-progress", "- Round to the nearest integer.", "- Round down to an integer."), ["functions/calculate-progress"]);
scenario("Reverted specification", () => fs.writeFileSync(file("styles/task-card"), card), [], { restored: ["styles/task-card"] });
scenario("Required component prop", () => {
  edit("components/empty-state", "      message: 'string'", "      message: 'string'\n      hint: 'string'");
  edit("components/empty-state", "- A paragraph with the message class that shows the message.", "- A paragraph with the message class that shows the message.\n- A second paragraph with the message class that shows the hint.");
  edit("components/task-results", '"Add your first task to get started."', '"Add your first task to get started." and the hint "Use the form above."');
  edit("components/task-results", '"Try a different search or filter."', '"Try a different search or filter." and the hint "Clear the search to see all tasks."');
}, ["components/empty-state", "components/task-results"]);
scenario("Renamed output", () => edit("functions/search-tasks", "output: functions/searchTasks.ts", "output: functions/findTasks.ts"), ["functions/search-tasks", "pages/dashboard"]);
scenario("New page", () => {
  fs.writeFileSync(file("pages/about"), "---\nid: pages/about\ntype: page\noutput: pages/About.tsx\nimports: []\nexports:\n  - name: About\n    kind: component\n    props: {}\n---\n\n# About Page\n\nA main element with the level-one heading \"About\" and the paragraph \"Compiled from Markdown.\"\n");
  edit("app", "  - pages/statistics\n", "  - pages/statistics\n  - pages/about\n");
  edit("app", "- /statistics shows the Statistics page\n", "- /statistics shows the Statistics page\n- /about shows the About page\n");
}, ["app", "pages/about"]);
rejected("Deleted module that is still imported", () => fs.rmSync(file("pages/about")), "LLMC005");
scenario("Deleted module", () => fs.writeFileSync(file("app"), app), [], { restored: ["app"] });
// The feature from demo 6: every module that can see Task is re-evaluated,
// and nothing else. The application sees it through the contract of the store.
scenario("Public data model with a new required property", () => {
  edit("models/task", "- createdAt: string", '- priority: TaskPriority\n- createdAt: string');
  edit("models/task", 'TaskStatus is one of "pending" or "completed".', 'TaskStatus is one of "pending" or "completed".\nTaskPriority is one of "low", "normal" or "high".');
  edit("models/task", "  - name: TaskStatus\n    kind: type", "  - name: TaskStatus\n    kind: type\n  - name: TaskPriority\n    kind: type");
  edit("functions/create-task", "- The status is pending and completedAt is null.", '- The status is pending, the priority is "normal" and completedAt is null.');
  edit("functions/parse-tasks", '- status is "pending" or "completed".', '- status is "pending" or "completed".\n- priority is "low", "normal" or "high".');
  edit("components/task-card", "- Omit the description", '- Below the description, a paragraph shows "Priority: " followed by the priority.\n- Omit the description');
}, ["models/task", "functions/calculate-progress", "functions/calculate-statistics", "functions/create-task", "functions/filter-tasks", "functions/parse-tasks", "functions/search-tasks",
  "functions/sort-tasks", "functions/toggle-task", "state/task-store", "components/task-card", "components/task-list", "components/task-results", "pages/dashboard", "pages/statistics",
  "app", "tests/calculate-progress", "tests/filter-tasks", "tests/task-card"]);
// With the model used here, the previous step is rejected: it imports
// SortDirection from the wrong module and forgets the type of a button, both
// against explicit instructions. A user has to say it again in the source.
scenario("The same change after clarifying two specifications", () => {
  edit("functions/sort-tasks", "- Do not mutate the input.", "- Do not mutate the input.\n- The file has two import statements: Task comes from ../models/task and SortDirection comes\n  from ../models/taskView.");
  edit("components/task-card", "- Delete button with the deleteButton class", '- Delete button with type="button" and the deleteButton class');
}, ["functions/sort-tasks", "components/task-card", "components/task-list", "components/task-results", "pages/dashboard", "app", "tests/task-card"]);

console.log("clean build without cache");
const incremental = results.at(-1).tree;
const clean = compile("--clean", "--no-cache");
const equal = clean.ok && clean.log.tree_hash === incremental && clean.log.inference_requests === clean.log.modules.length;
console.log(`${equal ? "pass" : "FAIL"}  incremental tree ${incremental} equals clean tree ${clean.log.tree_hash}`);
fs.writeFileSync(path.join(repo, "benchmarks/results/scenarios.json"), JSON.stringify({
  scenarios: results, history: { edits: results.length, incremental, clean: clean.log.tree_hash, cleanRequests: clean.log.inference_requests, equal },
}, null, 2) + "\n");
process.exit(equal && results.every((r) => r.pass) ? 0 : 1);
