// The LLMC workspace API. Answers from KV when it can, and otherwise asks the
// container to compile. Every answer is stored by the exact edited text, so
// the same edit never reaches the model twice.

import { Container, getContainer } from "@cloudflare/containers";
import { mcp } from "./mcp";

interface Env {
  LLMC: DurableObjectNamespace<LlmcContainer>;
  KV: KVNamespace;
  AI_ACCOUNT_ID: string;
  AI_TOKEN: string;
  BASE_VERSION: string;
  NEURON_CAP: string;
  HOURLY_PER_IP: string;
  ALLOWED_ORIGINS: string;
}

export class LlmcContainer extends Container<Env> {
  defaultPort = 8080;
  sleepAfter = "5m";
  constructor(ctx: DurableObjectState<{}>, env: Env) {
    super(ctx, env);
    this.envVars = { CLOUDFLARE_ACCOUNT_ID: env.AI_ACCOUNT_ID, CLOUDFLARE_API_TOKEN: env.AI_TOKEN };
  }
}

type Compiled = {
  ok: boolean;
  neurons?: number;
  error?: string;
  plan?: string;
  log?: string;
  changed?: { path: string; before: string | null; after: string | null }[];
  dist?: Record<string, string>;
};

const MONTH = 60 * 60 * 24 * 30;
const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  svg: "image/svg+xml",
  json: "application/json",
};

function cors(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
  const ok = allowed.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return ok ? { "access-control-allow-origin": origin, "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type", vary: "origin" } : {};
}

function json(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
}

async function sha256(text: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function container(env: Env) {
  return getContainer(env.LLMC, "main");
}

/** Store a built app under p/<id>/ and return its path. */
async function storePreview(env: Env, id: string, dist: Record<string, string>): Promise<string> {
  for (const [path, b64] of Object.entries(dist)) {
    let bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    if (path === "index.html") {
      // The build links its assets from the site root; the preview lives in a folder.
      const html = new TextDecoder().decode(bytes).replaceAll('="/assets/', '="./assets/');
      bytes = new TextEncoder().encode(html);
    }
    const ext = path.split(".").pop() ?? "";
    await env.KV.put(`p/${id}/${path}`, bytes, { expirationTtl: MONTH, metadata: { type: TYPES[ext] ?? "application/octet-stream" } });
  }
  return `/p/${id}/`;
}

async function base(env: Env): Promise<unknown> {
  const key = `base:${env.BASE_VERSION}`;
  const cached = await env.KV.get(key, "json");
  if (cached) return cached;
  const r = await container(env).fetch("http://container/base");
  if (!r.ok) throw new Error(`container answered ${r.status}`);
  const b = (await r.json()) as { spec: Record<string, string>; generated: Record<string, string>; dist: Record<string, string> };
  const preview = await storePreview(env, `base-${env.BASE_VERSION}`, b.dist);
  const body = { spec: b.spec, generated: b.generated, preview };
  await env.KV.put(key, JSON.stringify(body));
  return body;
}

// Workers AI neurons used today. The free allocation renews at 00:00 UTC, so the day is a UTC day.
const neuronKey = () => `u:day:${new Date().toISOString().slice(0, 10)}`;

/**
 * Approximate limits: KV is eventually consistent, which is enough for a cap.
 * Returns the neurons left today, or the reason a new compilation is refused.
 */
async function allow(env: Env, ip: string): Promise<{ budget: number } | { refused: string }> {
  const hour = `n:ip:${ip}:${new Date().toISOString().slice(0, 13)}`;
  const [used, h] = await Promise.all([env.KV.get(neuronKey()), env.KV.get(hour)]);
  const budget = Number(env.NEURON_CAP) - Number(used ?? 0);
  if (budget <= 0) return { refused: "The workspace has used today's model budget. Edits someone already compiled still work. The budget renews at 00:00 UTC." };
  if (Number(h ?? 0) >= Number(env.HOURLY_PER_IP)) return { refused: "You have reached the limit of new compilations for this hour. Try again later." };
  await env.KV.put(hour, String(Number(h ?? 0) + 1), { expirationTtl: 60 * 60 * 2 });
  return { budget };
}

async function spend(env: Env, neurons: number | undefined): Promise<void> {
  if (!neurons) return;
  const key = neuronKey();
  await env.KV.put(key, String(Number((await env.KV.get(key)) ?? 0) + neurons), { expirationTtl: 60 * 60 * 48 });
}

async function compile(request: Request, env: Env, headers: Record<string, string>): Promise<Response> {
  const raw = await request.text();
  if (raw.length > 32_000) return json({ ok: false, error: "The edit is too large." }, 413, headers);
  let files: Record<string, string>;
  try {
    files = (JSON.parse(raw) as { files: Record<string, string> }).files;
  } catch {
    return json({ ok: false, error: "Send JSON: { files: { path: text } }." }, 400, headers);
  }
  if (!files || typeof files !== "object") return json({ ok: false, error: "Send JSON: { files: { path: text } }." }, 400, headers);

  const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)));
  const id = (await sha256(`${env.BASE_VERSION}\n${JSON.stringify(sorted)}`)).slice(0, 32);
  const cached = await env.KV.get(`r:${id}`, "json");
  if (cached) return json({ ...(cached as object), cached: true }, 200, headers);

  const allowed = await allow(env, request.headers.get("cf-connecting-ip") ?? "unknown");
  if ("refused" in allowed) return json({ ok: false, error: allowed.refused }, 429, headers);

  const r = await container(env).fetch("http://container/compile", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ files: sorted, budget: allowed.budget }),
  });
  const result = (await r.json()) as Compiled;
  await spend(env, result.neurons);
  if (r.status !== 200) return json(result, r.status, headers);

  const { dist, ...rest } = result;
  const body = { ...rest, preview: result.ok && dist ? await storePreview(env, id, dist) : null };
  // A rejected build is the answer for this text, so it is kept too. A run that stopped
  // without a diagnostic, or an outage (unreachable, no model, timeout, HTTP), is not.
  const rejected = /error\[LLMC\d+\]/.test(result.log ?? "") && !/LLMC40[1267]/.test(result.log ?? "");
  if (result.ok || (!result.error && rejected)) await env.KV.put(`r:${id}`, JSON.stringify(body), { expirationTtl: MONTH });
  return json({ ...body, cached: false }, 200, headers);
}

async function preview(path: string, env: Env): Promise<Response> {
  const key = path.endsWith("/") ? `${path.slice(1)}index.html` : path.slice(1);
  const { value, metadata } = await env.KV.getWithMetadata<{ type: string }>(key, "arrayBuffer");
  if (!value) return new Response("Not found", { status: 404 });
  return new Response(value, {
    headers: { "content-type": metadata?.type ?? "application/octet-stream", "cache-control": "public, max-age=86400",
      "x-content-type-options": "nosniff",
      // The app is code a model wrote from a visitor's words: let it reach nothing outside itself.
      "content-security-policy": "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'none'; form-action 'none'; frame-ancestors https://llmc.shem.dev http://127.0.0.1:8099 http://localhost:8099",
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/mcp" || url.pathname === "/mcp/server-card") return await mcp(request, env);
    const headers = cors(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    try {
      if (request.method === "GET" && url.pathname === "/api/base") return json(await base(env), 200, headers);
      if (request.method === "POST" && url.pathname === "/api/compile") return await compile(request, env, headers);
      if ((request.method === "GET" || request.method === "HEAD") && url.pathname.startsWith("/p/")) return await preview(url.pathname, env);
      if (url.pathname === "/") return new Response("LLMC workspace API. See https://llmc.shem.dev/workspace.html\nRead-only MCP server for documentation and status: https://llmc-api.shem.dev/mcp", { headers: { "content-type": "text/plain" } });
      return json({ ok: false, error: "Not found." }, 404, headers);
    } catch (e) {
      return json({ ok: false, error: `The workspace is unavailable right now: ${(e as Error).message}` }, 503, headers);
    }
  },
};
