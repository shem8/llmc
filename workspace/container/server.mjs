// Compile server for the LLMC workspace. Runs inside the container, behind the
// Worker. It holds one prepared copy of the task manager and compiles edited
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
  base ??= { spec: await tree(join(BASE, "spec")), generated: await tree(join(BASE, "generated")) };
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

async function compile(files) {
  const { spec, generated } = await loadBase();
  const problem = check(files, spec);
  if (problem) return { status: 400, body: { ok: false, error: problem } };

  const dir = await mkdtemp(join(tmpdir(), "job-"));
  try {
    await cp(BASE, dir, { recursive: true, verbatimSymlinks: true, filter: (src) => !src.startsWith(join(BASE, ".llmc", "cache")) && !src.startsWith(join(BASE, "dist")) });
    // Every job shares one cache, so a module compiled once is never compiled again.
    await symlink(join(BASE, ".llmc", "cache"), join(dir, ".llmc", "cache"));
    for (const [path, text] of Object.entries(files)) await writeFile(join(dir, "spec", path), text);

    const plan = await run(["-p", dir, "plan"], dir);
    const build = await run(["-p", dir, "build"], dir);
    if (build.code === null) return { status: 503, body: { ok: false, error: "The compiler stopped before it finished. Press Save to try again." } };
    const after = await tree(join(dir, "generated"));
    const changed = [];
    for (const path of new Set([...Object.keys(generated), ...Object.keys(after)])) {
      if (generated[path] !== after[path]) changed.push({ path, before: generated[path] ?? null, after: after[path] ?? null });
    }
    const dist = {};
    if (build.code === 0) {
      for (const f of await walk(join(dir, "dist"))) dist[f] = (await readFile(join(dir, "dist", f))).toString("base64");
    }
    return { status: 200, body: { ok: build.code === 0, plan: plan.log, log: build.log, changed, dist } };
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
      const { files } = JSON.parse(raw || "{}");
      const result = await serial(() => compile(files));
      return send(result.status, result.body);
    }
    send(404, { ok: false, error: "Not found." });
  } catch (e) {
    send(500, { ok: false, error: String(e?.message ?? e) });
  }
}).listen(PORT, () => console.log(`llmc workspace server on :${PORT}`));
