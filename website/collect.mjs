// Regenerates website/data.js from the compiled examples:
//   node website/collect.mjs
// To compile them again: llmc -p website/examples/before compile
// (also after, and store/base, store/policy, store/loyal and store/customer).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const here = path.join(import.meta.dirname, "examples");
const read = (p) => fs.readFileSync(path.join(here, p), "utf8");
const body = (p) => read(p).split("\n---\n")[1].trim();

// The store: what each edit changed, with LLMC and when the same model wrote
// everything again with its usual settings (see store/again).
const parts = ["models/customer", "models/order", "models/refund", "functions/loyalty", "functions/shipping", "functions/refund-policy", "functions/refund-email", "functions/discount", "functions/order-total", "functions/receipt"];
const header = (id) => read(`store/base/spec/${id}.md`).split("\n---\n")[0];
const output = (id) => header(id).match(/^output: (.*)$/m)[1];
const uses = Object.fromEntries(parts.map((id) => [id, [...header(id).matchAll(/^  - ((?:models|functions)\/.*)$/gm)].map((m) => m[1])]));
const above = (id) => parts.filter((p) => uses[p].includes(id)).flatMap((p) => [p, ...above(p)]).filter((p, i, all) => all.indexOf(p) === i);
const compiled = (build) => Object.fromEntries(parts.map((id) => [id, read(`store/${build}/generated/${output(id)}`).trim()]));
const written = (answer) => {
  const files = read(`store/again/${answer}.txt`).split(/^===\s*/m).slice(1).map((f) => {
    const end = f.indexOf("\n");
    return [f.slice(0, end).trim(), f.slice(end).split("\n").filter((l) => !l.startsWith("```")).join("\n").trim()];
  });
  const found = new Map(files);
  return Object.fromEntries(parts.map((id) => {
    if (!found.has(output(id))) throw new Error(`${answer}: no ${output(id)}`);
    return [id, found.get(output(id))];
  }));
};
// Layout, imports, quotes and punctuation at line ends do not count as a difference.
const code = (text) => text.split("\n").filter((l) => l.trim() && !/^import|^\s*\/\//.test(l));
const same = (a, b) => [a, b].map((t) => code(t).join("").replace(/[\s;,]+/g, "").replaceAll("'", '"')).reduce((x, y) => x === y);
const changed = (a, b) => parts.filter((id) => !same(a[id], b[id]));
const shape = (text) => code(text).map((l) => [l.length - l.trimStart().length, l.trim().length]);
const shapes = (files) => parts.map((id) => shape(files[id]));

const base = compiled("base"), first = written("base-1");
const edits = [
  { key: "policy", part: "functions/refund-policy", before: "If the refund is over $500, ask a manager.", after: "If the refund is over $200, ask a manager." },
  { key: "loyal", part: "functions/loyalty", before: "A customer of 3 years or more is loyal.", after: "A customer of 2 years or more is loyal." },
  { key: "customer", part: "models/customer", before: "", after: "country: string" },
].map((e) => {
  const now = compiled(e.key), again = written(e.key);
  for (const [build, line] of [["base", e.before], [e.key, e.after]]) if (!read(`store/${build}/spec/${e.part}.md`).includes(line)) throw new Error(`${e.key}: "${line}" is not in ${build}`);
  const exact = parts.filter((id) => now[id] !== base[id]);
  return { ...e, llmc: exact, rebuilt: e.key === "customer" ? above(e.part) : [], again: changed(first, again), llmcShape: shapes(now), againShape: shapes(again) };
});
const runs = ["base-1", "base-2", "base-3"].map((n) => written(n));
const verified = JSON.parse(read("store/verify.json"));
if (Object.values(verified.artifacts).some((h) => h.length !== 1)) throw new Error("the clean builds differ");
const store = {
  parts, titles: parts.map((id) => body(`store/base/spec/${id}.md`).split("\n")[0].slice(2)),
  llmc: shapes(base), again: shapes(first), edits,
  // Each line of every run, and whether the first run has it too.
  runs: runs.map((files) => parts.flatMap((id) => {
    const left = code(first[id]).map((l) => l.trim());
    return code(files[id]).map((l) => { const i = left.indexOf(l.trim()); if (i >= 0) left.splice(i, 1); return [l.trim().length, i < 0 ? 1 : 0]; });
  })),
  shipping: [first, written("policy")].map((f) => code(f["functions/shipping"]).join("\n")),
};

const diff = (kind) => {
  const { stdout } = spawnSync("git", ["diff", "--no-index", "--no-color", "-U2", `before/${kind}`, `after/${kind}`], { cwd: here, encoding: "utf8" });
  const files = stdout.split(/^diff --git .*\n/m).slice(1).map((f) => {
    const lines = f.split("\n").slice(0, -1);
    const start = lines.findIndex((l) => l.startsWith("@@"));
    return { file: lines[start - 1].replace(/^\+\+\+ b\/after\/(generated|spec)\//, ""), lines: lines.slice(start).map((l) => (l.startsWith("@@") ? "@@" : l)) };
  });
  const count = (sign) => files.reduce((n, f) => n + f.lines.filter((l) => l.startsWith(sign)).length, 0);
  return { files, added: count("+"), removed: count("-") };
};
const data = { store, code: diff("generated"), words: diff("spec") };
fs.writeFileSync(path.join(import.meta.dirname, "data.js"), `// Generated by collect.mjs. Do not edit.\nconst LLMC = ${JSON.stringify(data, null, 1)};\n`);
for (const e of edits) console.log(e.key, "llmc", e.llmc.join(" "), "| rebuilt", e.rebuilt.length, "| again", e.again.length, e.again.join(" "));
console.log("code", data.code.files.length, data.code.added, data.code.removed, "words", data.words.files.length, data.words.added, data.words.removed);
