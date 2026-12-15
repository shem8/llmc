// The LLMC workspace: edit specs, send them to the workspace API, show the result.

const API = new URLSearchParams(location.search).get("api") ?? "https://llmc-api.shem.dev";
const $ = (id) => document.getElementById(id);

const IDEAS = {
  heading: { path: "components/dashboard-header.md", from: '"My Tasks"', to: '"Today\'s Plan"' },
  color: { path: "styles/theme.md", from: "--color-primary is #3454d1", to: "--color-primary is #1f7a4d" },
  sort: { path: "pages/dashboard.md", from: '"all" and "newest"', to: '"all" and "oldest"' },
  empty: { path: "components/task-results.md", from: '"Add your first task to get started."', to: '"Nothing here yet. What is the first thing on your list?"' },
};

let base = null; // { spec, generated, preview }
let current = null; // path of the open spec
let generated = {}; // generated files of the last good build
const edits = {}; // path -> edited text

const escape = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const output = (specText) => specText.match(/^output:\s*(\S+)/m)?.[1];

function status(text, kind = "") {
  $("status").textContent = text;
  $("status").dataset.kind = kind;
}

function select(tab) {
  for (const t of document.querySelectorAll('[role="tab"]')) {
    const on = t.id === `tab-${tab}`;
    t.setAttribute("aria-selected", String(on));
    $(t.getAttribute("aria-controls")).hidden = !on;
  }
}

function renderFiles() {
  const groups = {};
  for (const path of Object.keys(base.spec).sort()) (groups[path.includes("/") ? path.split("/")[0] : ""] ??= []).push(path);
  $("files").innerHTML = Object.entries(groups)
    .map(([group, paths]) => `<li><p>${group}</p><ul>${paths.map((p) => `<li><button type="button" data-path="${p}"${p === current ? ' aria-current="true"' : ""}>${p.slice(group ? group.length + 1 : 0).replace(/\.md$/, "")}${p in edits ? '<i title="Edited"> ●</i>' : ""}</button></li>`).join("")}</ul></li>`)
    .join("");
}

function renderCode() {
  const out = current && output(edits[current] ?? base.spec[current]);
  $("code-path").textContent = out ? `generated/${out}` : "";
  $("code").textContent = out ? (generated[out] ?? "This module has no output file.") : "";
}

function open(path) {
  current = path;
  $("path").textContent = `spec/${path}`;
  $("text").value = edits[path] ?? base.spec[path];
  $("text").disabled = false;
  $("reset").hidden = !(path in edits);
  $("edited").textContent = path in edits ? "edited" : "";
  renderFiles();
  renderCode();
}

function edited() {
  const text = $("text").value;
  if (text === base.spec[current]) delete edits[current];
  else edits[current] = text;
  $("reset").hidden = !(current in edits);
  $("edited").textContent = current in edits ? "edited" : "";
  $("compile").disabled = Object.keys(edits).length === 0;
  renderFiles();
}

/** Line diff by longest common subsequence; small files only. */
function diff(a, b) {
  const x = (a ?? "").split("\n"), y = (b ?? "").split("\n");
  const n = x.length, m = y.length;
  const t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = x[i] === y[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) out.push([" ", x[i++]]), j++;
    else if (j < m && (i === n || t[i][j + 1] >= t[i + 1][j])) out.push(["+", y[j++]]);
    else out.push(["-", x[i++]]);
  }
  // Keep two lines of context around each change.
  const keep = out.map((_, k) => out.slice(Math.max(0, k - 2), k + 3).some(([s]) => s !== " "));
  let html = "", skipped = false;
  out.forEach(([s, line], k) => {
    if (!keep[k]) { if (!skipped) html += `<span class="gap">…</span>`; skipped = true; return; }
    skipped = false;
    html += `<span class="${s === "+" ? "add" : s === "-" ? "del" : ""}">${s} ${escape(line)}</span>`;
  });
  return html;
}

function renderResult(r) {
  const recompiled = (r.plan ?? "").split("\n").filter((l) => /^RECOMPILE/.test(l)).map((l) => l.replace(/^RECOMPILE\s+/, ""));
  const total = Object.keys(base.spec).length;
  let html = `<p class="summary"><b>${recompiled.length} of ${total} modules recompiled.</b> ${r.ok ? "Everything else was reused." : "The build was rejected, so the app below is the last one that worked."}</p>`;
  if (recompiled.length) html += `<ul class="plan">${recompiled.map((l) => `<li>${escape(l)}</li>`).join("")}</ul>`;
  if (r.changed?.length) html += r.changed.map((c) => `<p class="ws-label">generated/${escape(c.path)}</p><pre class="diff">${diff(c.before, c.after)}</pre>`).join("");
  else if (r.ok) html += `<p class="quiet">The generated code is the same as before.</p>`;
  $("changes").innerHTML = html;
  $("log").textContent = [r.plan, r.log].filter(Boolean).join("\n").trim();
}

async function compile() {
  const files = { ...edits };
  $("compile").disabled = true;
  const started = Date.now();
  const tick = setInterval(() => status(`Compiling… ${Math.round((Date.now() - started) / 1000)} s. Most edits take 10 to 60 seconds.`, "busy"), 1000);
  status("Compiling…", "busy");
  try {
    const res = await fetch(`${API}/api/compile`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ files }) });
    const r = await res.json();
    if (!res.ok && !r.plan) throw new Error(r.error ?? `The server answered ${res.status}.`);
    renderResult(r);
    const seconds = Math.round((Date.now() - started) / 1000);
    if (r.ok) {
      for (const c of r.changed ?? []) if (c.after === null) delete generated[c.path]; else generated[c.path] = c.after;
      $("app").src = API + r.preview;
      status(r.cached ? "Done. Someone compiled exactly this before, so it came from the cache." : `Done in ${seconds} s.`, "ok");
      select(r.changed?.length ? "changes" : "app");
    } else {
      status("LLMC rejected the result. See What changed and Log.", "error");
      select("log");
    }
    renderCode();
  } catch (e) {
    status(e.message, "error");
  } finally {
    clearInterval(tick);
    $("compile").disabled = Object.keys(edits).length === 0;
  }
}

function idea(name) {
  const { path, from, to } = IDEAS[name];
  const text = edits[path] ?? base.spec[path];
  if (!text.includes(from)) return open(path);
  open(path);
  $("text").value = text.replace(from, to);
  edited();
  const at = $("text").value.indexOf(to);
  $("text").focus();
  $("text").setSelectionRange(at, at + to.length);
  status("Edited. Press Compile.");
}

async function start() {
  try {
    const res = await fetch(`${API}/api/base`);
    if (!res.ok) throw new Error();
    base = await res.json();
  } catch {
    $("files").innerHTML = `<li class="loading">The workspace server is not reachable right now.</li>`;
    status("The workspace server is not reachable right now. Try again in a minute.", "error");
    return;
  }
  generated = { ...base.generated };
  $("app").src = API + base.preview;
  open("components/dashboard-header.md");
  $("files").addEventListener("click", (e) => { const b = e.target.closest("button[data-path]"); if (b) open(b.dataset.path); });
  $("text").addEventListener("input", edited);
  $("reset").addEventListener("click", () => { delete edits[current]; open(current); edited(); });
  $("compile").addEventListener("click", compile);
  document.querySelector(".ideas").addEventListener("click", (e) => { const b = e.target.closest("[data-idea]"); if (b) idea(b.dataset.idea); });
  for (const t of document.querySelectorAll('[role="tab"]')) t.addEventListener("click", () => select(t.id.slice(4)));
}

start();
