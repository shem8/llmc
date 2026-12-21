// The LLMC workspace: edit specs in Monaco, send them to the workspace API, show the result.

const API = new URLSearchParams(location.search).get("api") ?? "https://llmc-api.shem.dev";
const MONACO = "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min";
const $ = (id) => document.getElementById(id);

const IDEAS = {
  cells: { path: "functions/draw-grid.md", from: 'a live cell as "█" and a dead cell as "·"', to: 'a live cell as "O" and a dead cell as "."' },
  steps: { path: "app.md", from: "It is 4 unless given", to: "It is 6 unless given" },
  wrap: { path: "functions/next-generation.md", from: "Cells beyond the edge count as\ndead.", to: "The board wraps around: the\ncells beyond an edge are those on the opposite edge." },
  toad: { path: "functions/patterns.md", from: "(2,3), (3,2), (3,3)\n", to: "(2,3), (3,2), (3,3)\n- toad, two rows of three that shift back and forth: (0,1), (0,2), (0,3), (1,0), (1,1), (1,2)\n" },
};

let monaco = null;
let base = null; // { spec, generated, preview }
let current = null; // "spec/<path>" or "generated/<path>" of the open file
let generated = {}; // generated files of the last good build
let editor, codeView;
const models = {}; // "spec/<path>" -> Monaco model of the spec
const expanded = new Set(["spec", "spec/functions"]);

const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pascal = (s) => s.split(/[-_. ]/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const camel = (s) => { const p = pascal(s); return p && p[0].toLowerCase() + p.slice(1); };
const KINDS = { models: "model", functions: "function", state: "state", components: "component", pages: "page", styles: "style", tests: "test" };
const kindOf = (id) => (id === "app" ? "app" : KINDS[id.split("/")[0]]);
// The generated file of a spec, by the same rules as the compiler (docs/language.md).
function output(path, text) {
  const head = text.startsWith("---\n") ? text.slice(4).split(/\n---(\n|$)/)[0] : "";
  const field = (name) => head.match(new RegExp(`^${name}:\\s*(\\S+)`, "m"))?.[1];
  if (field("output")) return field("output");
  const id = field("id") ?? path.replace(/\.md$/, "");
  const kind = field("type") ?? kindOf(id);
  const list = (name) => (head.match(new RegExp(`^${name}:\\s*\\[([^\\]]*)\\]`, "m"))?.[1] ?? "").split(",").map((n) => n.trim()).filter(Boolean);
  const raw = text.replace(/^---\n[\s\S]*?\n---(\n|$)/, "");
  // A line, or a bullet that is not nested, that starts with a name in code font declares it.
  const declared = [...new Set([...raw.replace(/```[\s\S]*?```/g, "").matchAll(/^ ?(?:[-*+] )?`([A-Za-z_$][\w$]*|--[A-Za-z0-9-]+)`/gm)].map((m) => m[1]))];
  const exports = head.match(/^exports:/m) ? list("exports") : ["test", "app"].includes(kind) ? [] : declared;
  const body = raw.replace(/```[\s\S]*?```|`[^`\n]*`/g, "");
  const mentioned = [...body.matchAll(/(?<![\w.@\/-])@((?:models|functions|state|components|pages|styles|tests)\/[a-z0-9\/-]*[a-z0-9]|app)(?![\w-])/g)].map((m) => m[1]);
  const imports = [...list("imports"), ...mentioned];
  const slash = id.lastIndexOf("/"), dir = slash < 0 ? "" : id.slice(0, slash + 1), name = id.slice(slash + 1);
  const single = ["function", "component", "page"].includes(kind) && exports.length === 1 ? exports[0] : null;
  const file = {
    model: `${camel(name)}.ts`,
    function: `${single ?? camel(name)}.ts`,
    component: `${single ?? pascal(name)}.tsx`,
    page: `${single ?? pascal(name)}.tsx`,
    state: `${pascal(name)}.tsx`,
    // The playground builds a command-line program, whose app is app.ts.
    app: "app.ts",
    style: exports.some((e) => !e.startsWith("--")) ? `${name}.module.css` : `${name}.css`,
    test: imports.some((i) => ["component", "page", "state", "app"].includes(kindOf(i))) ? `${pascal(name)}.test.tsx` : `${camel(name)}.test.ts`,
  }[kind];
  return file && dir + file;
}
const isSpec = (file) => file?.startsWith("spec/");
const specPath = (file) => file.slice(5);
const language = (path) => ({ md: "markdown", ts: "typescript", tsx: "typescript", js: "javascript", css: "css", json: "json", html: "html" })[path.split(".").pop()] ?? "plaintext";
const edits = () => Object.fromEntries(Object.entries(models).filter(([f, m]) => m.getValue() !== base.spec[specPath(f)]).map(([f, m]) => [specPath(f), m.getValue()]));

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

/* Monaco */

function loadMonaco() {
  return new Promise((resolve, reject) => {
    // Workers come from the CDN, so start them from a same-origin blob.
    self.MonacoEnvironment = { getWorkerUrl: () => URL.createObjectURL(new Blob([`self.MonacoEnvironment={baseUrl:"${MONACO}/"};importScripts("${MONACO}/vs/base/worker/workerMain.js");`], { type: "text/javascript" })) };
    const s = document.createElement("script");
    s.src = `${MONACO}/vs/loader.js`;
    s.onerror = reject;
    s.onload = () => { require.config({ paths: { vs: `${MONACO}/vs` } }); require(["vs/editor/editor.main"], () => resolve(self.monaco), reject); };
    document.head.append(s);
  });
}

const dark = () => document.documentElement.dataset.theme === "dark" || (document.documentElement.dataset.theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);

function themes() {
  monaco.editor.defineTheme("llmc-light", { base: "vs", inherit: true, rules: [], colors: { "editor.background": "#ffffff", "editor.lineHighlightBackground": "#eaf2ee", "editorLineNumber.foreground": "#9db3a8", "editor.selectionBackground": "#ffe14f88" } });
  monaco.editor.defineTheme("llmc-dark", { base: "vs-dark", inherit: true, rules: [], colors: { "editor.background": "#0c211a", "editor.lineHighlightBackground": "#153329", "editorLineNumber.foreground": "#4f7366", "editor.selectionBackground": "#ffe14f44", "editorGutter.background": "#0c211a" } });
  const apply = () => monaco.editor.setTheme(dark() ? "llmc-dark" : "llmc-light");
  apply();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply);
}

function createEditors() {
  const common = { automaticLayout: true, fontFamily: getComputedStyle(document.documentElement).getPropertyValue("--mono"), fontSize: 13, lineHeight: 21, minimap: { enabled: false }, scrollBeyondLastLine: false, renderLineHighlight: "line", padding: { top: 12 }, tabSize: 2, overviewRulerLanes: 0 };
  // Generated code imports files the browser does not have, so turn off type errors.
  monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: true });
  monaco.languages.typescript.typescriptDefaults.setCompilerOptions({ jsx: monaco.languages.typescript.JsxEmit.Preserve, allowNonTsExtensions: true });
  $("text").textContent = "";
  editor = monaco.editor.create($("text"), { ...common, wordWrap: "on", ariaLabel: "Spec editor" });
  codeView = monaco.editor.create($("code"), { ...common, readOnly: true, domReadOnly: true, ariaLabel: "Generated code" });
  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => { if (!$("compile").disabled) compile(); });
}

/* File tree */

function tree() {
  const root = { spec: {}, generated: {} };
  const add = (top, path) => { let node = root[top]; const parts = path.split("/"); for (const p of parts.slice(0, -1)) node = node[p] ??= {}; node[parts.at(-1)] = null; };
  for (const p of Object.keys(base.spec)) add("spec", p);
  for (const p of Object.keys(generated)) add("generated", p);
  return root;
}

function icon(name) {
  const ext = name.split(".").pop();
  const [label, cls] = { md: ["M", "md"], tsx: ["⚛", "tsx"], ts: ["TS", "ts"], css: ["#", "css"], json: ["{}", "json"], html: ["<>", "html"] }[ext] ?? ["·", ""];
  return `<span class="ico ${cls}" aria-hidden="true">${label}</span>`;
}

function renderTree() {
  const entries = (node) => node === root ? Object.entries(node) : Object.entries(node).sort(([a, x], [b, y]) => (x === null) - (y === null) || a.localeCompare(b));
  const root = tree();
  const level = (node, prefix, depth) => entries(node).map(([name, child]) => {
    const path = `${prefix}${name}`;
    const pad = `style="--d:${depth}"`;
    if (child === null) {
      return `<li role="none"><button type="button" role="treeitem" data-file="${escape(path)}" ${pad}${path === current ? ' aria-current="true"' : ""}>${icon(name)}<span class="name">${escape(name)}</span></button></li>`;
    }
    const open = expanded.has(path);
    return `<li role="none"><button type="button" role="treeitem" class="folder" data-folder="${escape(path)}" aria-expanded="${open}" ${pad}><span class="chev" aria-hidden="true"></span><span class="name">${escape(name)}</span></button>${open ? `<ul role="group" style="--d:${depth}">${level(child, `${path}/`, depth + 1)}</ul>` : ""}</li>`;
  }).join("");
  $("files").innerHTML = level(root, "", 0);
}

/* Editing */

function model(file) {
  return models[file] ??= monaco.editor.createModel(base.spec[specPath(file)], "markdown", monaco.Uri.parse(`file:///${file}`));
}

function open(file) {
  current = file;
  for (let i = file.indexOf("/"); i > 0; i = file.indexOf("/", i + 1)) expanded.add(file.slice(0, i));
  if (isSpec(file)) {
    editor.setModel(model(file));
    editor.updateOptions({ readOnly: false });
  } else {
    const m = monaco.editor.getModel(monaco.Uri.parse(`gen:///${file}`));
    if (m) m.setValue(generated[file.slice(10)] ?? "");
    editor.setModel(m ?? monaco.editor.createModel(generated[file.slice(10)] ?? "", language(file), monaco.Uri.parse(`gen:///${file}`)));
    editor.updateOptions({ readOnly: true });
  }
  $("path").textContent = file;
  refresh();
  renderCode();
}

function refresh() {
  $("compile").disabled = Object.keys(edits()).length === 0;
  renderTree();
}

function renderCode() {
  const out = isSpec(current) ? output(specPath(current), models[current].getValue()) : current.slice(10);
  $("code-path").textContent = out ? `generated/${out}` : "";
  const text = out ? (generated[out] ?? "// This module has no output file.") : "";
  codeView.setModel(monaco.editor.createModel(text, language(out ?? "x.txt")));
}

/* Saving */

const recompiled = (r) => (r.plan ?? "").split("\n").filter((l) => /^RECOMPILE/.test(l)).length;

async function compile() {
  const files = edits();
  $("compile").disabled = true;
  const started = Date.now();
  const tick = setInterval(() => status(`Saving and compiling… ${Math.round((Date.now() - started) / 1000)} s. Most edits take 10 to 60 seconds.`, "busy"), 1000);
  status("Saving and compiling…", "busy");
  try {
    const res = await fetch(`${API}/api/compile`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ files }) });
    const r = await res.json();
    if (!res.ok && !r.plan) throw new Error(r.error ?? `The server answered ${res.status}.`);
    const seconds = Math.round((Date.now() - started) / 1000);
    if (r.ok) {
      for (const c of r.changed ?? []) if (c.after === null) delete generated[c.path]; else generated[c.path] = c.after;
      $("app").src = API + r.preview;
      status(`${r.cached ? "Done, from the cache: someone saved exactly this before." : `Done in ${seconds} s.`} ${recompiled(r)} of ${Object.keys(base.spec).length} modules recompiled.`, "ok");
    } else {
      status("LLMC rejected the result, so the program is the last one that worked. The Log shows why.", "error");
      select("log");
    }
    $("log").textContent = [r.plan, r.log].filter(Boolean).join("\n").trim();
    if (!isSpec(current)) open(current); else { renderTree(); renderCode(); }
  } catch (e) {
    status(e.message, "error");
  } finally {
    clearInterval(tick);
    $("compile").disabled = Object.keys(edits()).length === 0;
  }
}

function idea(name) {
  const { path, from, to } = IDEAS[name];
  const file = `spec/${path}`;
  open(file);
  const m = models[file];
  const match = m.findMatches(from, false, false, true, null, false)[0];
  if (!match) return;
  editor.executeEdits("idea", [{ range: match.range, text: to }]);
  const at = m.getPositionAt(m.getOffsetAt(match.range.getStartPosition()));
  const end = m.getPositionAt(m.getOffsetAt(at) + to.length);
  editor.setSelection(new monaco.Selection(at.lineNumber, at.column, end.lineNumber, end.column));
  editor.revealRangeInCenter(editor.getSelection());
  editor.focus();
  status("Edited. Press Save.");
}

async function start() {
  const editorReady = loadMonaco().then((m) => { monaco = m; });
  try {
    const res = await fetch(`${API}/api/base`);
    if (!res.ok) throw new Error();
    base = await res.json();
  } catch {
    $("files").innerHTML = `<li class="loading">The playground is not reachable right now.</li>`;
    status("The playground is not reachable right now. Try again in a minute.", "error");
    return;
  }
  generated = { ...base.generated };
  $("app").src = API + base.preview;
  // Show the tree right away; the editor follows once Monaco has loaded.
  current = "spec/app.md";
  renderTree();
  $("files").addEventListener("click", (e) => {
    const f = e.target.closest("[data-folder]");
    if (f) { const p = f.dataset.folder; expanded.has(p) ? expanded.delete(p) : expanded.add(p); renderTree(); return; }
    const b = e.target.closest("[data-file]");
    if (!b) return;
    if (editor) open(b.dataset.file); else { current = b.dataset.file; renderTree(); }
  });
  for (const t of document.querySelectorAll('[role="tab"]')) t.addEventListener("click", () => select(t.id.slice(4)));
  try {
    await editorReady;
  } catch {
    status("The editor could not load. Check your connection and reload the page.", "error");
    return;
  }
  themes();
  createEditors();
  open(current);
  editor.onDidChangeModelContent(() => { if (isSpec(current)) { $("compile").disabled = Object.keys(edits()).length === 0; renderCode(); } });
  $("compile").addEventListener("click", compile);
  document.querySelector(".ideas").addEventListener("click", (e) => { const b = e.target.closest("[data-idea]"); if (b) idea(b.dataset.idea); });
}

start();
