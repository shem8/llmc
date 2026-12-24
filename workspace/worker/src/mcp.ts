// A read-only MCP server about LLMC: documentation, error codes, the commands
// for common tasks, and the project's status. It runs nothing: no tool compiles,
// calls a model or changes any state. Transport: stateless Streamable HTTP, one
// JSON-RPC message per POST, answered as JSON.

const REPO = "shem8/llmc";
const RAW = `https://raw.githubusercontent.com/${REPO}/main/`;
const BLOB = `https://github.com/${REPO}/blob/main/`;
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

export interface McpEnv {
  KV: KVNamespace;
  BASE_VERSION: string;
  NEURON_CAP: string;
}

const DOCS: Record<string, { path: string; title: string; about: string }> = {
  language: { path: "docs/language.md", title: "The specification language", about: "where files go, mentions with @, exports, the optional header, module types, command-line programs, defaults, and how to write specifications that compile" },
  diagnostics: { path: "docs/diagnostics.md", title: "Diagnostics", about: "every error and warning code, what it means and what to do" },
  architecture: { path: "docs/architecture.md", title: "Architecture", about: "the stages from specification to checked code, caching and the dependency graph" },
  reproducibility: { path: "docs/reproducibility.md", title: "Reproducibility", about: "what makes the same input give the same code, Workers AI, and what can change the output" },
  measurements: { path: "docs/benchmark-results.md", title: "Measurements", about: "benchmark results, including what does not work" },
  readme: { path: "README.md", title: "README", about: "quick start, commands and the repository layout" },
  skill: { path: "skills/llmc/SKILL.md", title: "Agent skill", about: "how an AI agent works in an LLMC project: the change loop and how to write a specification" },
  contributing: { path: "AGENTS.md", title: "Working on the compiler", about: "for changes to LLMC itself: layout, build and test commands, rules" },
};

const TASKS: Record<string, string> = {
  install: "Install llmc",
  new_project: "Start a new project",
  change_spec: "Change what the software does",
  fix_rejected_module: "Fix a module the compiler rejected",
  run_without_model: "Try LLMC without a model",
  reproduce_build: "Lock, verify and reproduce a build",
  use_workers_ai: "Compile with Cloudflare Workers AI instead of Ollama",
};

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
export const TOOLS = [
  {
    name: "how_to",
    title: "Commands for a task",
    description: "The shell commands to run, in order, for a common LLMC task, with what each one does: installing, starting a project, changing a spec, fixing a rejected module and more. Use it when someone asks how to do something with LLMC. The commands run on their own machine; this server runs nothing.",
    inputSchema: {
      type: "object",
      properties: { task: { type: "string", enum: Object.keys(TASKS), description: Object.entries(TASKS).map(([k, v]) => `${k}: ${v}`).join("; ") } },
      required: ["task"],
    },
    annotations: readOnly,
  },
  {
    name: "explain_diagnostic",
    title: "Explain an error code",
    description: "What an LLMC error or warning code means and what to change to fix it, from the diagnostics reference. Use it when llmc check, build or test prints a code. Accepts LLMC104, 104 or error[LLMC104].",
    inputSchema: { type: "object", properties: { code: { type: "string", description: "The code, such as LLMC104" } }, required: ["code"] },
    annotations: readOnly,
  },
  {
    name: "search_docs",
    title: "Search the documentation",
    description: "Find the sections of the LLMC documentation that match a question or keywords, and return each with its text and a link. Use it for questions about the spec language, the compiler or the project that the other tools do not cover.",
    inputSchema: { type: "object", properties: { query: { type: "string", description: "Words to look for, such as \"exports\" or \"command-line program\"" } }, required: ["query"] },
    annotations: readOnly,
  },
  {
    name: "read_doc",
    title: "Read a document",
    description: `Read one LLMC document in full, as Markdown. Use it when a search result is not enough and the whole document is needed. ${Object.entries(DOCS).map(([k, d]) => `${k}: ${d.about}`).join("; ")}.`,
    inputSchema: { type: "object", properties: { name: { type: "string", enum: Object.keys(DOCS), description: "Which document to read, such as language or diagnostics" } }, required: ["name"] },
    annotations: readOnly,
  },
  {
    name: "get_status",
    title: "Project status",
    description: "The latest LLMC release and npm version, the version on main, whether the main branch's checks pass, and how much of today's model budget the online playground has left. Use it before suggesting an install or the playground.",
    inputSchema: { type: "object", properties: {} },
    annotations: { ...readOnly, idempotentHint: false },
  },
];

const INSTRUCTIONS = `LLMC compiles plain-English Markdown specifications into TypeScript: a React app or a command-line program. Each file in spec/ describes one file in generated/. The same text, model and settings give the same code, and only changed files compile again.
This server answers questions and runs nothing. Use how_to for the commands of a task, explain_diagnostic for an error code such as LLMC104, search_docs and read_doc for the documentation, and get_status for versions and the playground. Run the commands on the user's machine.
Rules that matter most: never edit generated/; when a module is rejected, make its specification more precise and compile again.`;

// ---- Fetching, with the edge cache in front of GitHub ----

const memo = new Map<string, { at: number; text: string }>();
async function text(url: string, ttl = 600): Promise<string> {
  const hit = memo.get(url);
  if (hit && Date.now() - hit.at < ttl * 1000) return hit.text;
  const r = await fetch(url, { headers: { "user-agent": "llmc-mcp" }, cf: { cacheTtl: ttl, cacheEverything: true } });
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  const t = await r.text();
  memo.set(url, { at: Date.now(), text: t });
  return t;
}
const doc = (name: string) => text(RAW + DOCS[name].path);

// GitHub's heading anchors: lower case, punctuation dropped, spaces to hyphens.
const anchor = (h: string) => h.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s/g, "-");

type Section = { doc: string; heading: string; body: string };
function sections(name: string, md: string): Section[] {
  const out: Section[] = [];
  let current: Section = { doc: name, heading: DOCS[name].title, body: "" };
  let fence = false;
  for (const line of md.split("\n")) {
    if (/^(```|~~~)/.test(line)) fence = !fence;
    const h = !fence && /^#{1,3} (.+)/.exec(line);
    if (h) {
      if (current.body.trim()) out.push(current);
      current = { doc: name, heading: h[1].trim(), body: "" };
    } else current.body += `${line}\n`;
  }
  if (current.body.trim()) out.push(current);
  return out;
}

// ---- Tools ----

async function howTo(task: string): Promise<string> {
  switch (task) {
    case "install": {
      const npm = await npmVersion();
      return [
        "# Install llmc",
        npm
          ? `On macOS or Linux (arm64 or x64), from npm (version ${npm}):\n\n    npm install --global llmc-cli\n    llmc --version\n\nOr run it without installing: \`npx llmc-cli --help\`.\n\nOr build it from source with Rust 1.88 or later:`
          : "Build it from source with Rust 1.88 or later:",
        "\n    cargo install --git https://github.com/shem8/llmc llmc-cli\n",
        "A project also needs Node.js 22 and pnpm, and a model: Ollama with `qwen2.5-coder:14b` (`ollama pull qwen2.5-coder:14b`, a 9 GB download), or Cloudflare Workers AI (see how_to use_workers_ai).",
      ].join("\n");
    }
    case "new_project":
      return `# Start a new project

    llmc -p my-app init                                 # compiler.toml, spec/ with a starter app, and toolchain/
    pnpm install --frozen-lockfile --dir my-app/toolchain
    ollama pull qwen2.5-coder:14b                       # the model compiler.toml names
    llmc -p my-app lock                                 # record the model and toolchain in compiler.lock
    llmc -p my-app dev                                  # compile, serve, and recompile on every save

Then describe the app in my-app/spec/app.md, and add one Markdown file per source file: models/, functions/, state/, components/, pages/, styles/ and tests/. Use another file by mentioning it, such as @components/task-card.

For a command-line program instead of a web app, set \`framework = "node"\` and \`styling = "none"\` under [target] in compiler.toml. \`llmc build\` then writes dist/cli.mjs.

Read read_doc language before writing specifications.`;
    case "change_spec":
      return `# Change what the software does

1. Find the specification that describes the behavior. Its path gives the output: spec/functions/filter-tasks.md becomes generated/functions/filterTasks.ts.
2. Edit the English. Keep each paragraph and list item on one line. Never edit generated/: the next compile replaces it.
3. Check it without a model:

    llmc -p PROJECT check

4. See which modules will compile again, and why:

    llmc -p PROJECT plan

5. Compile and run the tests (or \`build\`, or \`dev\`):

    llmc -p PROJECT test

6. If a module is rejected or a test fails, read the error (explain_diagnostic gives the fix for its code), make that specification more precise, and run the tests again. Change a test's specification only when the test is wrong.`;
    case "fix_rejected_module":
      return `# Fix a module the compiler rejected

LLMC asks the model once per module and never repairs its output, so the fix is in the specification.

1. Look up the code in \`error[LLMC…]\` with explain_diagnostic.
2. See exactly what the model was given, including the real shape of every module it imports:

    llmc -p PROJECT inspect MODULE_ID

3. Make the specification more precise: mention the module it should use with @ and name the type or function, give exact texts, and write out the empty, invalid and boundary cases.
4. Compile that module, its dependencies and the modules that use it:

    llmc -p PROJECT compile --module MODULE_ID

Do not edit generated/. If the same code keeps failing, a larger model may help (inference.model in compiler.toml).`;
    case "run_without_model":
      return `# Try LLMC without a model

Recorded model answers let every stage run except the model:

    git clone https://github.com/shem8/llmc.git && cd llmc
    cargo install --path crates/llmc-cli
    pnpm install --frozen-lockfile --dir target-toolchains/react
    llmc -p examples/retry-policy --replay examples/retry-policy/recordings test

The result must equal the committed examples/retry-policy/generated tree. Or edit a specification in the browser at https://llmc.shem.dev/workspace.html, which compiles on the server.`;
    case "reproduce_build":
      return `# Lock, verify and reproduce a build

    llmc -p PROJECT lock                        # record the model and toolchain in compiler.lock
    llmc -p PROJECT --locked build              # fail if the model or toolchain differs from compiler.lock
    llmc -p PROJECT verify --runs 5             # compile five times without the cache and compare every hash
    llmc -p PROJECT --record recordings build   # save every raw model answer
    llmc -p PROJECT --replay recordings test    # rebuild from them without a model, for example in CI

Every build also writes the model, its settings and the machine to generated/llmc-build.toml. Read read_doc reproducibility for what is and is not claimed.`;
    case "use_workers_ai":
      return `# Compile with Cloudflare Workers AI

In compiler.toml:

    [inference]
    backend = "workers-ai"
    base_url = "https://api.cloudflare.com/client/v4"
    model = "@cf/qwen/qwen2.5-coder-32b-instruct"

The account and the credential come from the environment, never from compiler.toml:

    export CLOUDFLARE_ACCOUNT_ID=...   # from the dashboard address
    export CLOUDFLARE_API_TOKEN=...    # a token with Workers AI permission only

Then run \`llmc -p PROJECT lock\` to record the new model. Workers AI includes 10,000 free neurons a day. A hosted model publishes no weights digest, so the lockfile records it as unknown.`;
    default:
      throw new UserError(`Unknown task "${task}". Use one of: ${Object.keys(TASKS).join(", ")}.`);
  }
}

async function explain(input: string): Promise<string> {
  const digits = /(\d{3})/.exec(input)?.[1];
  if (!digits) throw new UserError(`"${input}" is not an LLMC code. Codes look like LLMC104.`);
  const code = `LLMC${digits}`;
  const md = await doc("diagnostics");
  let section = "";
  for (const line of md.split("\n")) {
    const h = /^## (.+)/.exec(line);
    if (h) section = h[1].trim();
    const cells = line.split("|").map((c) => c.trim());
    if (cells[1] === code) {
      return `${code} (${section})\n\nMeaning: ${cells[2]}\n\nWhat to do: ${cells[3]}\n\nAll codes: ${BLOB}docs/diagnostics.md#${anchor(section)}`;
    }
  }
  throw new UserError(`${code} is not a code LLMC reports. The first digit says where a problem is found: 0 configuration and the graph, 1 and 2 generated code, 3 the model's answer, 4 the model connection, 5 lockfile, cache and toolchain. See ${BLOB}docs/diagnostics.md`);
}

async function search(query: string): Promise<string> {
  const terms = query.toLowerCase().split(/[^\p{L}\p{N}@_-]+/u).filter((t) => t.length > 1);
  if (terms.length === 0) throw new UserError("Give at least one word to search for.");
  // A document that cannot be fetched right now is left out rather than failing the search.
  const settled = await Promise.allSettled(Object.keys(DOCS).map(async (n) => sections(n, await doc(n))));
  const all = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  if (all.length === 0) throw new Error("the documentation could not be fetched");
  const count = (hay: string, t: string) => hay.split(t).length - 1;
  const scored = all
    .map((s) => {
      const h = s.heading.toLowerCase();
      const b = s.body.toLowerCase();
      const hits = terms.filter((t) => h.includes(t) || b.includes(t)).length;
      const score = terms.reduce((n, t) => n + 5 * count(h, t) + Math.min(count(b, t), 10), 0) * hits;
      return { s, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  if (scored.length === 0) return `Nothing matches "${query}". Documents: ${Object.entries(DOCS).map(([k, d]) => `${k} (${d.about})`).join("; ")}.`;
  return scored
    .map(({ s }) => {
      const body = s.body.trim();
      const excerpt = body.length > 1200 ? `${body.slice(0, 1200)}…` : body;
      return `## ${s.heading} (read_doc ${s.doc})\n${BLOB}${DOCS[s.doc].path}#${anchor(s.heading)}\n\n${excerpt}`;
    })
    .join("\n\n---\n\n");
}

async function npmVersion(): Promise<string | null> {
  try {
    return (JSON.parse(await text("https://registry.npmjs.org/llmc-cli/latest", 300)) as { version?: string }).version ?? null;
  } catch {
    return null;
  }
}

async function status(env: McpEnv): Promise<string> {
  const cached = await env.KV.get("mcp:status");
  let s = cached ? (JSON.parse(cached) as Record<string, string>) : null;
  if (!s) {
    const gh = (path: string) => text(`https://api.github.com/repos/${REPO}/${path}`, 300).then((t) => JSON.parse(t)).catch(() => null);
    const [release, runs, cargo, npm] = await Promise.all([
      gh("releases/latest"),
      gh("actions/runs?branch=main&per_page=20"),
      text(`${RAW}Cargo.toml`, 300).catch(() => ""),
      npmVersion(),
    ]);
    const latest = new Map<string, { conclusion: string | null; status: string; head_sha: string; html_url: string }>();
    for (const r of (runs?.workflow_runs ?? []) as { name: string; conclusion: string | null; status: string; head_sha: string; html_url: string }[]) {
      if (!latest.has(r.name)) latest.set(r.name, r);
    }
    s = {
      release: release?.tag_name ? `${release.tag_name}, published ${String(release.published_at).slice(0, 10)}: ${release.html_url}` : "none yet",
      npm: npm ? `llmc-cli ${npm}` : "not published yet",
      main: /^version = "(.+)"/m.exec(cargo)?.[1] ?? "unknown",
      checks: [...latest].map(([name, r]) => `${name}: ${r.status === "completed" ? r.conclusion : r.status} (${r.head_sha.slice(0, 7)}) ${r.html_url}`).join("\n  ") || "unknown",
    };
    await env.KV.put("mcp:status", JSON.stringify(s), { expirationTtl: 300 });
  }
  const used = Number((await env.KV.get(`u:day:${new Date().toISOString().slice(0, 10)}`)) ?? 0);
  const left = Math.max(0, Number(env.NEURON_CAP) - used);
  return `LLMC status

Latest release: ${s.release}
npm: ${s.npm}
Version on main: ${s.main}
Checks on main:
  ${s.checks}

Playground: https://llmc.shem.dev/workspace.html
  Example project: Conway's Game of Life (base ${env.BASE_VERSION})
  Model budget left today: ${left} of ${env.NEURON_CAP} Workers AI neurons; it renews at 00:00 UTC. Edits someone already compiled are answered from the cache at no cost.`;
}

// ---- JSON-RPC ----

class UserError extends Error {}
type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };

async function call(name: string, args: Record<string, unknown>, env: McpEnv): Promise<string> {
  const str = (k: string) => {
    const v = args[k];
    if (typeof v !== "string" || !v.trim()) throw new UserError(`"${k}" is required.`);
    return v.trim();
  };
  switch (name) {
    case "how_to": return howTo(str("task"));
    case "explain_diagnostic": return explain(str("code"));
    case "search_docs": return search(str("query"));
    case "read_doc": {
      const n = str("name");
      if (!DOCS[n]) throw new UserError(`Unknown document "${n}". Use one of: ${Object.keys(DOCS).join(", ")}.`);
      return `${BLOB}${DOCS[n].path}\n\n${await doc(n)}`;
    }
    case "get_status": return status(env);
    default: throw new RpcError(-32602, `Unknown tool: ${name}`);
  }
}

class RpcError extends Error {
  code: number;
  constructor(code: number, message: string) {
    super(message);
    this.code = code;
  }
}

async function handle(msg: Rpc, env: McpEnv): Promise<unknown> {
  const p = msg.params ?? {};
  switch (msg.method) {
    case "initialize": {
      const asked = String(p.protocolVersion ?? "");
      return {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: { name: "llmc", title: "LLMC documentation and status", version: "1.0.0", websiteUrl: "https://llmc.shem.dev" },
        instructions: INSTRUCTIONS,
      };
    }
    case "ping": return {};
    case "tools/list": return { tools: TOOLS };
    case "tools/call": {
      try {
        const out = await call(String(p.name), (p.arguments ?? {}) as Record<string, unknown>, env);
        return { content: [{ type: "text", text: out }] };
      } catch (e) {
        if (e instanceof RpcError) throw e;
        const message = e instanceof UserError ? e.message : `Could not answer right now: ${(e as Error).message}`;
        return { content: [{ type: "text", text: message }], isError: true };
      }
    }
    case "resources/list":
      return { resources: Object.entries(DOCS).map(([k, d]) => ({ uri: `llmc://docs/${k}`, name: k, title: d.title, description: d.about, mimeType: "text/markdown" })) };
    case "resources/templates/list": return { resourceTemplates: [] };
    case "resources/read": {
      const name = String(p.uri ?? "").replace("llmc://docs/", "");
      if (!DOCS[name]) throw new RpcError(-32002, `Resource not found: ${p.uri}`);
      return { contents: [{ uri: `llmc://docs/${name}`, mimeType: "text/markdown", text: await doc(name) }] };
    }
    case "prompts/list": return { prompts: [] };
    default: throw new RpcError(-32601, `Method not found: ${msg.method}`);
  }
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, GET, OPTIONS",
  "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id, authorization",
  "access-control-expose-headers": "mcp-protocol-version",
};

// The Server Card (SEP-2127), served at <endpoint>/server-card.
export const SERVER_CARD = {
  name: "io.github.shem8/llmc",
  title: "LLMC documentation and status",
  description: "Read-only answers about LLMC, a compiler from plain-English Markdown specifications to TypeScript: the commands for a task, error codes, the documentation, and the project's status. It runs nothing.",
  version: "1.0.0",
  websiteUrl: "https://llmc.shem.dev",
  icons: [{ src: "https://llmc.shem.dev/icon.svg", mimeType: "image/svg+xml", sizes: ["any"] }],
  repository: { url: "https://github.com/shem8/llmc", source: "github" },
  remotes: [{ type: "streamable-http", url: "https://llmc-api.shem.dev/mcp" }],
  tools: TOOLS.map(({ name, title, description }) => ({ name, title, description })),
};

export async function mcp(request: Request, env: McpEnv): Promise<Response> {
  if (new URL(request.url).pathname === "/mcp/server-card") {
    return new Response(JSON.stringify(SERVER_CARD, null, 2), { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600", ...CORS } });
  }
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method === "GET" && (request.headers.get("accept") ?? "").includes("text/html")) {
    return new Response("LLMC MCP server (read-only). Add https://llmc-api.shem.dev/mcp to your MCP client as a Streamable HTTP server. About: https://llmc.shem.dev/llms.txt", { headers: { "content-type": "text/plain; charset=utf-8", ...CORS } });
  }
  // No server-to-client stream and no sessions: every answer comes back on its POST.
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { allow: "POST, OPTIONS", ...CORS } });

  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...CORS } });
  let msg: Rpc | Rpc[];
  try {
    const raw = await request.text();
    if (raw.length > 64_000) return reply({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Request too large" } }, 413);
    msg = JSON.parse(raw);
  } catch {
    return reply({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }
  const one = async (m: Rpc) => {
    if (!m || m.jsonrpc !== "2.0" || typeof m.method !== "string") return { jsonrpc: "2.0", id: m?.id ?? null, error: { code: -32600, message: "Invalid request" } };
    if (m.id === undefined) return null; // a notification needs no answer
    try {
      return { jsonrpc: "2.0", id: m.id, result: await handle(m, env) };
    } catch (e) {
      const code = e instanceof RpcError ? e.code : -32603;
      return { jsonrpc: "2.0", id: m.id, error: { code, message: (e as Error).message } };
    }
  };
  if (Array.isArray(msg)) {
    const out = (await Promise.all(msg.map(one))).filter((r) => r !== null);
    return out.length ? reply(out) : new Response(null, { status: 202, headers: CORS });
  }
  const out = await one(msg);
  return out ? reply(out) : new Response(null, { status: 202, headers: CORS });
}
