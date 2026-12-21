// Run with `node --test tooling/validate.test.mjs`. Exercises the helper through its real
// JSON protocol, with a minimal staged dependency tree.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { after, test } from "node:test";

const root = fs.mkdtempSync(path.join(import.meta.dirname, "../.test-"));
after(() => fs.rmSync(root, { recursive: true, force: true }));
fs.mkdirSync(path.join(root, "models"));
fs.writeFileSync(path.join(root, "models/task.ts"), "export interface Task { id: string; done: boolean }\n");

const run = (request) => {
  const r = spawnSync("node", [path.join(import.meta.dirname, "validate.mjs")], { input: JSON.stringify(request), encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};
const taskImport = { module: "models/task", specifier: "../models/task", css: false, names: ["Task"], types: ["Task"] };
const module = (code, exports, over = {}) => run({
  op: "module", root, code, imports: [taskImport], externals: ["react"], cssVariables: [],
  module: { id: "m", output: "functions/count.ts", exports, ...over },
});
const count = [{ name: "count", kind: "function", signature: "(tasks: Task[]) => number" }];
const header = 'import type { Task } from "../models/task";\n';
const codes = (r) => r.diagnostics.map((d) => d.code);

test("accepts, formats and drops unused imports", () => {
  const r = module(`${header}import {useState} from 'react'\nexport function count(tasks: Task[]): number { return tasks.length }`, count);
  assert.deepEqual(r.diagnostics, []);
  assert.equal(r.code, `${header}export function count(tasks: Task[]): number {\n  return tasks.length;\n}\n`);
});

test("contracts are checked semantically", () => {
  const equivalent = module(`${header}type L = Array<Task>;\nexport const count = (t: L): number => t.length;`, count);
  assert.equal(equivalent.ok, true);
  const wrong = module(`${header}export function count(tasks: Task[]): string { return String(tasks.length) }`, count);
  assert.deepEqual(codes(wrong), ["LLMC203"]);
});

test("missing and undeclared exports", () => {
  assert.deepEqual(codes(module("export const other = 1;", count)), ["LLMC201", "LLMC202"]);
});

test("forbidden constructs", () => {
  const body = (s) => codes(module(`${header}export function count(tasks: Task[]): number { ${s}; return tasks.length }`, count));
  assert.deepEqual(body("const x: any = 1"), ["LLMC102"]);
  assert.deepEqual(body('void import("../models/task")'), ["LLMC103"]);
  assert.deepEqual(body('fetch("https://example.com")'), ["LLMC102"]);
  assert.deepEqual(body('eval("1")'), ["LLMC102"]);
  assert.deepEqual(body("// @ts-ignore\n const x: string = 1"), ["LLMC102"]);
});

test("undeclared imports are rejected even when unused", () => {
  assert.deepEqual(codes(module('import { x } from "lucide-react";\nexport function count(): number { return 1 }', count)), ["LLMC104"]);
  assert.deepEqual(codes(module('import { x } from "../secret";\nexport function count(): number { return 1 }', count)), ["LLMC104"]);
  assert.deepEqual(codes(module('import { Secret } from "../models/task";\nexport function count(): number { return 1 }', count)), ["LLMC104"]);
});

test("type and syntax errors", () => {
  assert.deepEqual(codes(module(`${header}export function count(tasks: Task[]): number { return tasks.size }`, count)), ["LLMC204"]);
  assert.equal(codes(module("export function count( {", count))[0], "LLMC101");
});

test("component props and inline styles", () => {
  const exports = [{ name: "Row", kind: "component", props: { task: "Task", "onPick?": "() => void" } }];
  const at = { output: "components/Row.tsx" };
  const ok = `${header}export function Row({ task, onPick }: { task: Task; onPick?: () => void }) { return <button type="button" onClick={onPick}>{task.id}</button>; }`;
  assert.deepEqual(module(ok, exports, at).diagnostics, []);
  const missing = `${header}export function Row({ task }: { task: Task }) { return <p>{task.id}</p>; }`;
  assert.deepEqual(codes(module(missing, exports, at)), ["LLMC203"]);
  const extra = `${header}export function Row({ task, x }: { task: Task; x: number }) { return <p>{task.id}{x}</p>; }`;
  assert.ok(codes(module(extra, exports, at)).every((c) => c === "LLMC203"));
  assert.deepEqual(codes(module(ok.replace(' type="button"', ""), exports, at)), ["LLMC106"]);
  const styled = ok.replace("<button", "<button style={{ color: 'red' }}");
  assert.deepEqual(codes(module(styled, exports, at)), ["LLMC105"]);
  assert.equal(module(styled, exports, { ...at, allow: ["inline-styles"] }).ok, true);
});

test("a declared stylesheet must be used", () => {
  const exports = [{ name: "Row", kind: "component", props: {} }];
  const at = { output: "components/Row.tsx" };
  fs.mkdirSync(path.join(root, "styles"), { recursive: true });
  fs.writeFileSync(path.join(root, "styles/row.module.css.d.ts"), "declare const styles: { readonly row: string };\nexport default styles;\n");
  const css = { module: "styles/row", specifier: "../styles/row.module.css", css: true, names: ["row"], types: [] };
  const row = (value) => run({
    op: "module", root, imports: [css], externals: ["react"], cssVariables: [], module: { id: "m", exports, ...at },
    code: `import styles from "../styles/row.module.css";\nexport function Row() { return <p className={${value}}>x</p>; }`,
  });
  assert.deepEqual(row("styles.row").diagnostics, []);
  assert.deepEqual(codes(row("`$styles.row`")), ["LLMC206"]);
  assert.deepEqual(codes(row("styles.nope")), ["LLMC204"]);
});

test("type interfaces are extracted without implementation", () => {
  const r = module("type Id = string;\n/** doc */\nexport interface Item { id: Id }\n", [{ name: "Item", kind: "type" }], { output: "models/item.ts" });
  assert.deepEqual(r.declarations.Item, { kind: "type", text: "type Id = string;\nexport interface Item {\n    id: Id;\n}" });
});

test("exports given only by name take their shape from the code", () => {
  const code = `${header}import type * as React from "react";\ninterface Props { tasks: Task[]; onPick: (id: string) => void }\n` +
    "export function count(tasks: Task[]): number { return tasks.length }\n" +
    "export function List({ tasks }: Props): React.ReactNode { return <p>{tasks.length}</p>; }\nexport type Mode = \"a\" | \"b\";\n";
  const names = ["count", "List", "Mode"].map((name) => ({ name, kind: "any" }));
  const r = module(code, names, { output: "components/List.tsx" });
  assert.deepEqual(r.diagnostics, []);
  assert.deepEqual(r.declarations.count, { kind: "value", text: "export function count(tasks: Task[]): number;" });
  assert.equal(r.declarations.List.kind, "value");
  assert.match(r.declarations.List.text, /^interface Props \{[^]*\}\nexport function List\(\{ tasks \}: Props\): React.ReactNode;$/);
  assert.deepEqual(r.declarations.Mode, { kind: "type", text: 'export type Mode = "a" | "b";' });
  assert.deepEqual(codes(module(code, [{ name: "count", kind: "type" }, { name: "List", kind: "any" }, { name: "Mode", kind: "any" }], { output: "components/List.tsx" })), ["LLMC203"]);
});

test("stylesheets", () => {
  const css = (code, names = ["card"]) => run({
    op: "module", root, code, imports: [], externals: [], cssVariables: ["--color"],
    module: { id: "s", output: "styles/s.module.css", exports: names.map((name) => ({ name, kind: "css-class" })) },
  });
  const r = css(".card{color:var(--color)} .card:hover input{color:red}");
  assert.deepEqual(r.diagnostics, []);
  assert.match(r.companions["styles/s.module.css.d.ts"], /readonly "card": string;/);
  assert.doesNotMatch(r.companions["styles/s.module.css.d.ts"], /\[/);
  assert.deepEqual(codes(css(".card{} .other{}")), ["LLMC202"]);
  assert.deepEqual(codes(css(".card{}", ["card", "title"])), ["LLMC201"]);
  assert.deepEqual(codes(css(".card{color:var(--nope)}")), ["LLMC205"]);
  assert.deepEqual(codes(css(".card{} input{}")), ["LLMC205"]);
  assert.deepEqual(codes(css('@import "https://x.test/a.css"; .card{}')), ["LLMC104"]);
  assert.deepEqual(codes(css(".card{background:url(https://x.test/a.png)}")), ["LLMC104"]);
  assert.deepEqual(codes(css(".card{")), ["LLMC101"]);
  assert.deepEqual(codes(css(".card{} color: red;")), ["LLMC101"]);
  assert.deepEqual(codes(css("@media (min-width: 1px) { color: red; } .card{}")), ["LLMC101"]);
  const theme = (code) => run({
    op: "module", root, code, imports: [], externals: [], cssVariables: [],
    module: { id: "t", output: "styles/theme.css", exports: [{ name: "--color", kind: "css-custom-property" }] },
  });
  assert.deepEqual(theme(":root { --color: red; }").diagnostics, []);
  assert.deepEqual(codes(theme("--color: red;")), ["LLMC101"]);
  assert.deepEqual(codes(css("@font-face { font-family: x; } .card{}")), []);
});

test("command-line programs", () => {
  const program = (code) => run({
    op: "module", root, code, imports: [], externals: [], cssVariables: [], node: true,
    module: { id: "app", output: "app.ts", exports: [{ name: "main", kind: "any" }] },
  });
  assert.deepEqual(codes(program('export function main(args: string[]): string { return args.join(" "); }')), []);
  assert.deepEqual(codes(program('export function main(args: string[]): string { console.log(args); return ""; }')), ["LLMC102"]);
  assert.deepEqual(codes(program('export function main(args: string[]): string { return process.argv.join(""); }')), ["LLMC102"]);
  assert.deepEqual(codes(program('export function main(args: string[]): string { return String(Math.random()); }')), ["LLMC102"]);
  assert.deepEqual(codes(program('export function main(args: string[]): string { return new Date().toString(); }')), ["LLMC102"]);
  assert.deepEqual(codes(program('export function main(args: string[]): string { const console = { a: 1 }; return String(console.a) + args.length; }')), []);
  assert.deepEqual(codes(program('const x = { console: 1 };\nexport function main(args: string[]): string { console.log(x.console); return args[0] ?? ""; }')), ["LLMC102"]);
});
