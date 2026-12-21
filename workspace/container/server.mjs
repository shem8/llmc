// Compile server for the LLMC workspace. Runs inside the container, behind the
// Worker. It holds one prepared copy of the example program and compiles edited
// copies of it, one request at a time.

import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { cp, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { tmpdir } from "node:os";

const BASE = process.env.LLMC_PROJECT ?? "/app/project";
const LLMC = process.env.LLMC_BIN ?? "llmc";
const PORT = Number(process.env.PORT ?? 8080);
const MAX_FILE = 6000;
const MAX_CHANGED = 4;
const TIMEOUT_MS = 280_000;
// Workers AI bills qwen2.5-coder-32b at 60,000 neurons per million input tokens
// and 90,909 per million output tokens.
const NEURONS_IN = 0.06;
const NEURONS_OUT = 0.090909;
// What one module is assumed to cost before it runs: above the 80 to 120 a module
// usually takes, so a Save is refused rather than run past the budget.
const ESTIMATE_PER_MODULE = 150;
// A call that ended in an error records no tokens. Charge it as a full prompt and
// an answer cut off at the output limit.
const WORST_PER_MODULE = Math.ceil(2000 * NEURONS_IN + 4096 * NEURONS_OUT);
// The playground shows and builds the program. Its generated tests are left out: nobody
// runs them here, and each one is a model call.
const HIDDEN = (path) => path.startsWith("tests/");

const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");

async function walk(dir, root = dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path, root)));
    else if (entry.isFile()) out.push(relative(root, path));
  }
  return out.sort();
}

async function tree(dir) {
  const files = {};
  for (const f of await walk(dir)) files[f] = await readFile(join(dir, f), "utf8");
  return files;
}

function run(args, cwd) {
  return new Promise((resolve) => {
    const child = spawn(LLMC, args, { cwd, env: process.env });
    let log = "";
    child.stdout.on("data", (d) => (log += d));
    child.stderr.on("data", (d) => (log += d));
    const timer = setTimeout(() => child.kill("SIGKILL"), TIMEOUT_MS);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, log: strip(log) });
    });
  });
}

let base;
async function loadBase() {
  const visible = (files) => Object.fromEntries(Object.entries(files).filter(([path]) => !HIDDEN(path)));
  base ??= { spec: visible(await tree(join(BASE, "spec"))), generated: visible(await tree(join(BASE, "generated"))) };
  return base;
}

function check(files, spec) {
  if (!files || typeof files !== "object" || Array.isArray(files)) return "Send { files: { path: text } }.";
  const entries = Object.entries(files);
  if (entries.length === 0) return "Change at least one file.";
  if (entries.length > MAX_CHANGED) return `Change at most ${MAX_CHANGED} files at a time.`;
  for (const [path, text] of entries) {
    if (!(path in spec)) return `Unknown file ${path}. Only the existing spec files can be edited.`;
    if (typeof text !== "string" || text.length > MAX_FILE) return `${path} must be text of at most ${MAX_FILE} characters.`;
  }
  return null;
}

/** Neurons a finished build used, from the token counts LLMC logs for each module. */
async function neuronsUsed(dir, planned) {
  try {
    const report = JSON.parse(await readFile(join(dir, ".llmc", "logs", "last-compile.json"), "utf8"));
    let total = 0;
    for (const m of report.modules) {
      if (m.action !== "compiled" && m.action !== "failed") continue;
      total += m.prompt_tokens || m.output_tokens ? m.prompt_tokens * NEURONS_IN + m.output_tokens * NEURONS_OUT : WORST_PER_MODULE;
    }
    return Math.ceil(total);
  } catch {
    // No report: the run stopped early. Charge every planned module at the worst case.
    return planned * WORST_PER_MODULE;
  }
}

async function compile(files, budget) {
  const { spec, generated } = await loadBase();
  const problem = check(files, spec);
  if (problem) return { status: 400, body: { ok: false, error: problem } };

  const dir = await mkdtemp(join(tmpdir(), "job-"));
  try {
    await cp(BASE, dir, { recursive: true, verbatimSymlinks: true, filter: (src) => !src.startsWith(join(BASE, ".llmc", "cache")) && !src.startsWith(join(BASE, "dist")) });
    // Every job shares one cache, so a module compiled once is never compiled again.
    await symlink(join(BASE, ".llmc", "cache"), join(dir, ".llmc", "cache"));
    await rm(join(dir, "spec", "tests"), { recursive: true, force: true });
    await rm(join(dir, ".llmc", "logs"), { recursive: true, force: true });
    for (const [path, text] of Object.entries(files)) await writeFile(join(dir, "spec", path), text);

    const plan = await run(["-p", dir, "plan"], dir);
    const planned = (plan.log.match(/^(?!REUSE\b)[A-Z]+ +\S+/gm) ?? []).length;
    if (Number.isFinite(budget) && planned * ESTIMATE_PER_MODULE > budget) {
      return { status: 429, body: { ok: false, neurons: 0, error: `This change needs ${planned} model ${planned === 1 ? "call" : "calls"}, and the workspace does not have enough of today's model budget left. Edits someone already compiled still work. The budget renews at 00:00 UTC.` } };
    }
    const build = await run(["-p", dir, "build"], dir);
    const neurons = await neuronsUsed(dir, planned);
    if (build.code === null) return { status: 503, body: { ok: false, neurons, error: "The compiler stopped before it finished. Press Save to try again." } };
    const after = Object.fromEntries(Object.entries(await tree(join(dir, "generated"))).filter(([path]) => !HIDDEN(path)));
    const changed = [];
    for (const path of new Set([...Object.keys(generated), ...Object.keys(after)])) {
      if (generated[path] !== after[path]) changed.push({ path, before: generated[path] ?? null, after: after[path] ?? null });
    }
    const dist = {};
    if (build.code === 0) {
      for (const f of await walk(join(dir, "dist"))) dist[f] = (await readFile(join(dir, "dist", f))).toString("base64");
    }
    return { status: 200, body: { ok: build.code === 0, neurons, plan: plan.log, log: build.log, changed, dist } };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

// One compile at a time: the shared cache and the model are used in order.
let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn, fn));

async function baseResponse() {
  const { spec, generated } = await loadBase();
  const dist = {};
  for (const f of await walk(join(BASE, "dist"))) dist[f] = (await readFile(join(BASE, "dist", f))).toString("base64");
  return { spec, generated, dist };
}

createServer(async (req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  try {
    if (req.method === "GET" && req.url === "/health") return send(200, { ok: true });
    if (req.method === "GET" && req.url === "/base") return send(200, await baseResponse());
    if (req.method === "POST" && req.url === "/compile") {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 64_000) return send(413, { ok: false, error: "Request too large." });
      }
      const { files, budget } = JSON.parse(raw || "{}");
      const result = await serial(() => compile(files, Number(budget)));
      return send(result.status, result.body);
    }
    send(404, { ok: false, error: "Not found." });
  } catch (e) {
    send(500, { ok: false, error: String(e?.message ?? e) });
  }
}).listen(PORT, () => console.log(`llmc workspace server on :${PORT}`));
