// LLMC target helper: validates and canonicalizes one generated module, or
// type-checks a whole generated tree. JSON request on stdin, JSON on stdout.
// It never executes generated code and never writes to disk.
import ts from "typescript";
import prettier from "prettier";
import postcss from "postcss";
import path from "node:path";
import { extractDeclarations } from "./extract-interface.mjs";

export const PRETTIER_OPTIONS = {
  printWidth: 88, tabWidth: 2, semi: true, singleQuote: false,
  trailingComma: "all", endOfLine: "lf",
};

export const COMPILER_OPTIONS = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ["lib.es2023.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  isolatedModules: true,
  skipLibCheck: true,
  noFallthroughCasesInSwitch: true,
  forceConsistentCasingInFileNames: true,
  types: [],
  noEmit: true,
};

const FORBIDDEN_GLOBALS = new Set([
  "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "eval", "Function",
  "require", "importScripts",
]);

// A command-line program runs in Node.js and in the browser preview, and returns
// what it prints, so it may not reach the process, the console, the page or the clock.
const NODE_FORBIDDEN = new Set([
  "process", "console", "globalThis", "window", "document", "navigator", "localStorage",
  "sessionStorage", "setTimeout", "setInterval", "setImmediate", "Date", "Deno", "Bun",
]);

/** Whether an identifier refers to a global, not a property or a declared name. */
function isReference(node) {
  const p = node.parent;
  if (!p) return true;
  if ((ts.isPropertyAccessExpression(p) || ts.isQualifiedName(p)) && p.name === node) return false;
  if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isPropertyDeclaration(p)
    || ts.isMethodDeclaration(p) || ts.isVariableDeclaration(p) || ts.isParameter(p) || ts.isFunctionDeclaration(p)
    || ts.isBindingElement(p) || ts.isTypeAliasDeclaration(p) || ts.isInterfaceDeclaration(p)
    || ts.isEnumMember(p) || ts.isImportSpecifier(p)) && p.name === node) return false;
  return true;
}

const diag = (code, message, line, hint) => ({ code, message, line: line ?? null, hint: hint ?? null });
const flat = (m) => ts.flattenDiagnosticMessageText(m, "\n");
const isTsx = (p) => p.endsWith(".tsx");
const isCss = (p) => p.endsWith(".css");

/** A compiler host with an in-memory overlay on top of the staging tree. */
function overlayHost(options, overlay) {
  const host = ts.createCompilerHost(options, true);
  const { fileExists, readFile, getSourceFile, directoryExists } = host;
  const dirs = new Set([...overlay.keys()].map((f) => path.dirname(f)));
  host.directoryExists = (d) => dirs.has(d) || directoryExists.call(host, d);
  host.fileExists = (f) => overlay.has(f) || fileExists.call(host, f);
  host.readFile = (f) => overlay.get(f) ?? readFile.call(host, f);
  host.getSourceFile = (f, v, ...rest) =>
    overlay.has(f)
      ? ts.createSourceFile(f, overlay.get(f), v, true)
      : getSourceFile.call(host, f, v, ...rest);
  return host;
}

const lineOf = (sf, pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;

/** Deterministic import normalization: drop unused, merge and sort. */
function organizeImports(file, code, overlay) {
  const files = new Map(overlay).set(file, code);
  const service = ts.createLanguageService({
    getCompilationSettings: () => COMPILER_OPTIONS,
    getScriptFileNames: () => [file],
    getScriptVersion: () => "1",
    getScriptSnapshot: (f) => {
      const t = files.get(f) ?? ts.sys.readFile(f);
      return t === undefined ? undefined : ts.ScriptSnapshot.fromString(t);
    },
    getCurrentDirectory: () => path.dirname(file),
    getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
    fileExists: (f) => files.has(f) || ts.sys.fileExists(f),
    readFile: (f) => files.get(f) ?? ts.sys.readFile(f),
    directoryExists: ts.sys.directoryExists,
    getDirectories: ts.sys.getDirectories,
    realpath: ts.sys.realpath,
  });
  const edits = service.organizeImports(
    { type: "file", fileName: file }, { newLineCharacter: "\n" }, {},
  );
  let out = code;
  const changes = edits.flatMap((e) => e.textChanges).sort((a, b) => b.span.start - a.span.start);
  for (const c of changes) {
    out = out.slice(0, c.span.start) + c.newText + out.slice(c.span.start + c.span.length);
  }
  service.dispose();
  return out;
}

function checkSyntaxTree(sf, req) {
  const out = [];
  // Names the file declares itself shadow the globals of the same name.
  const local = new Set();
  const collect = (n) => {
    const declares = ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isFunctionDeclaration(n)
      || ts.isBindingElement(n) || ts.isClassDeclaration(n) || ts.isImportSpecifier(n);
    if (declares && n.name && ts.isIdentifier(n.name)) local.add(n.name.text);
    ts.forEachChild(n, collect);
  };
  if (req.node) collect(sf);
  const declared = new Map(req.imports.map((i) => [i.specifier, i]));
  const allow = new Set(req.module.allow ?? []);
  const checkSpecifier = (node, spec) => {
    const line = lineOf(sf, node.getStart(sf));
    if (declared.has(spec)) return;
    if (req.externals.includes(spec)) return;
    const what = spec.startsWith(".") ? "which is not a declared module import" : "but the dependency is not permitted";
    out.push(diag("LLMC104", `Generated implementation imports "${spec}", ${what}.`, line,
      spec.startsWith(".") ? "Add the module to `imports` in the specification." : "Add it to [dependencies].allowed or change the specification."));
  };
  const visit = (node) => {
    const line = () => lineOf(sf, node.getStart(sf));
    if (ts.isImportDeclaration(node)) {
      const spec = node.moduleSpecifier.text;
      checkSpecifier(node, spec);
      const known = declared.get(spec);
      const bindings = node.importClause?.namedBindings;
      if (known && !known.css && bindings && ts.isNamedImports(bindings)) {
        for (const el of bindings.elements) {
          const name = (el.propertyName ?? el.name).text;
          if (!known.names.includes(name))
            out.push(diag("LLMC104", `"${name}" is not part of the public contract of ${known.module}.`, line()));
        }
      }
      return;
    }
    if (ts.isExportDeclaration(node) && node.moduleSpecifier)
      out.push(diag("LLMC202", "Re-exporting from another module is not permitted.", line()));
    if (ts.isExportAssignment(node))
      out.push(diag("LLMC202", "Default exports are not permitted; use named exports.", line()));
    if (node.kind === ts.SyntaxKind.AnyKeyword)
      out.push(diag("LLMC102", "The `any` type is not permitted by the language defaults.", line()));
    if (ts.isImportTypeNode(node))
      out.push(diag("LLMC103", "Inline import types are not permitted.", line()));
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
      out.push(diag("LLMC103", "Dynamic imports cannot be validated and are not permitted.", line()));
    if ((ts.isCallExpression(node) || ts.isNewExpression(node)) && ts.isIdentifier(node.expression)
      && FORBIDDEN_GLOBALS.has(node.expression.text))
      out.push(diag("LLMC102", `Use of \`${node.expression.text}\` is not permitted by the language defaults.`, line()));
    if (req.node && ts.isIdentifier(node) && NODE_FORBIDDEN.has(node.text) && isReference(node) && !local.has(node.text))
      out.push(diag("LLMC102", `A command-line program cannot use \`${node.text}\`: return what it prints, and use no clock.`, line()));
    if (req.node && ts.isPropertyAccessExpression(node) && node.getText(sf) === "Math.random")
      out.push(diag("LLMC102", "A command-line program gives the same output for the same input, so `Math.random` is not permitted.", line()));
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText(sf) === "button"
      && !node.attributes.properties.some((p) => ts.isJsxSpreadAttribute(p) || p.name.getText(sf) === "type"))
      out.push(diag("LLMC106", "A button needs an explicit `type`.", line()));
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(sf);
      if (name === "style" && !allow.has("inline-styles"))
        out.push(diag("LLMC105", "Inline styles are not permitted unless the specification allows them.", line(),
          "Add `allow: [inline-styles]` to the frontmatter if the behavior requires a computed style."));
      if (name === "dangerouslySetInnerHTML")
        out.push(diag("LLMC102", "`dangerouslySetInnerHTML` is not permitted.", line()));
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  // Organizing imports would silently drop an unused stylesheet, hiding that
  // the module renders without its declared styling.
  for (const i of req.imports.filter((i) => i.css && i.specifier.endsWith(".module.css"))) {
    const name = sf.statements.find((s) => ts.isImportDeclaration(s) && s.moduleSpecifier.text === i.specifier)?.importClause?.name?.text;
    let uses = 0;
    const count = (node) => {
      if (ts.isIdentifier(node) && node.text === name && !ts.isImportClause(node.parent)) uses++;
      ts.forEachChild(node, count);
    };
    if (name) count(sf);
    if (uses === 0) out.push(diag("LLMC206", `The declared stylesheet ${i.module} is never used.`, null, "Use its classes, or remove it from `imports`."));
  }
  if (/@ts-(ignore|expect-error|nocheck)/.test(sf.text))
    out.push(diag("LLMC102", "Type-checker suppression comments are not permitted."));
  return out;
}

function exportedNames(sf) {
  const names = new Map();
  for (const st of sf.statements) {
    const exported = ts.canHaveModifiers(st) && ts.getModifiers(st)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isExportDeclaration(st) && st.exportClause && ts.isNamedExports(st.exportClause)) {
      for (const e of st.exportClause.elements) names.set(e.name.text, "unknown");
    }
    if (!exported) continue;
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) names.set(d.name.getText(sf), "value");
    } else if (st.name) {
      names.set(st.name.text, ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) ? "type" : "value");
    }
  }
  return names;
}

/** Source that only type-checks when the artifact satisfies its contract. */
function contractSource(req) {
  const self = "./" + path.posix.basename(req.module.output).replace(/\.tsx?$/, "");
  const lines = ['import type * as React from "react";', `import * as Self from "${self}";`];
  for (const i of req.imports) {
    if (!i.css && i.types.length) lines.push(`import type { ${i.types.join(", ")} } from "${i.specifier}";`);
  }
  const ownTypes = req.module.exports.filter((e) => e.kind === "type").map((e) => e.name);
  if (ownTypes.length) lines.push(`import type { ${ownTypes.join(", ")} } from "${self}";`);
  const owner = new Map();
  const mark = (text, name) => { owner.set(lines.length + 1, name); lines.push(text); };
  req.module.exports.forEach((e, n) => {
    if (e.kind === "function" && e.signature) {
      mark(`export const check${n}: ${e.signature} = Self.${e.name};`, e.name);
    } else if (e.kind === "component" && e.props) {
      const props = Object.entries(e.props ?? {}).map(([k, v]) => `${k}: ${v}`).join("; ");
      lines.push(`type Props${n} = { ${props} };`);
      mark(`export const check${n}: (props: Props${n}) => React.ReactNode = Self.${e.name};`, e.name);
      mark(`export const keys${n}: Exclude<keyof Props${n}, keyof React.ComponentProps<typeof Self.${e.name}>> extends never ? true : "declared prop is not accepted" = true;`, e.name);
    } else if (e.kind === "type" && e.definition) {
      lines.push(`type Def${n} = ${e.definition};`);
      mark(`export const check${n} = (v: Def${n}): ${e.name} => v;`, e.name);
      mark(`export const back${n} = (v: ${e.name}): Def${n} => v;`, e.name);
    }
  });
  return { text: lines.join("\n") + "\n", owner };
}

/** Exports whose shape the frontmatter leaves to the generated code. */
function openExports(exports) {
  return exports.filter((e) =>
    e.kind === "any" || (e.kind === "type" && !e.definition) || (e.kind === "function" && !e.signature) || (e.kind === "component" && !e.props)
  ).map((e) => e.name);
}

async function typescriptModule(req) {
  const file = path.join(req.root, req.module.output);
  const diagnostics = [];
  const kind = isTsx(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const syntax = ts.transpileModule(req.code, { fileName: file, reportDiagnostics: true, compilerOptions: { jsx: ts.JsxEmit.ReactJSX } });
  for (const d of syntax.diagnostics ?? []) {
    diagnostics.push(diag("LLMC101", `Generated source has a syntax error: ${flat(d.messageText)}`, d.file && lineOf(d.file, d.start)));
  }
  if (diagnostics.length) return { ok: false, diagnostics };

  // Validate what the model wrote before canonicalization can hide anything.
  diagnostics.push(...checkSyntaxTree(ts.createSourceFile(file, req.code, ts.ScriptTarget.Latest, true, kind), req));
  if (diagnostics.length) return { ok: false, diagnostics };

  const code = await prettier.format(organizeImports(file, req.code, new Map()), { ...PRETTIER_OPTIONS, parser: "typescript" });
  const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, kind);
  const names = exportedNames(sf);
  for (const e of req.module.exports) {
    const got = names.get(e.name);
    if (!got) diagnostics.push(diag("LLMC201", `Declared export \`${e.name}\` is missing from the generated module.`));
    else if (got !== "unknown" && e.kind !== "any" && (e.kind === "type") !== (got === "type"))
      diagnostics.push(diag("LLMC203", `\`${e.name}\` must be ${e.kind === "type" ? "a type" : `a ${e.kind}, not a type`}.`));
  }
  for (const n of names.keys()) {
    if (!req.module.exports.some((e) => e.name === n))
      diagnostics.push(diag("LLMC202", `Generated module exports \`${n}\`, which is not declared in its contract.`, null, "Declare it in `exports`, or keep it private."));
  }
  if (diagnostics.length) return { ok: false, code, diagnostics };

  const contractFile = path.join(path.dirname(file), "__llmc_contract__.ts");
  const contract = contractSource(req);
  const overlay = new Map([[file, code], [contractFile, contract.text]]);
  const host = overlayHost(COMPILER_OPTIONS, overlay);
  const program = ts.createProgram([file, contractFile], COMPILER_OPTIONS, host);
  for (const d of [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics(), ...program.getGlobalDiagnostics()]) {
    const line = d.file && lineOf(d.file, d.start);
    if (d.file?.fileName === contractFile) {
      const name = contract.owner.get(line);
      diagnostics.push(diag("LLMC203", `Public contract mismatch${name ? ` for \`${name}\`` : ""}: ${flat(d.messageText)}`));
    } else {
      const where = d.file && d.file.fileName !== file ? `${path.relative(req.root, d.file.fileName)}: ` : "";
      diagnostics.push(diag("LLMC204", `${where}TS${d.code}: ${flat(d.messageText)}`, line));
    }
  }
  if (diagnostics.length) return { ok: false, code, diagnostics };
  return { ok: true, code, companions: {}, declarations: extractDeclarations(file, code, openExports(req.module.exports), COMPILER_OPTIONS, host), diagnostics };
}

async function cssModule(req) {
  const diagnostics = [];
  const isModule = req.module.output.endsWith(".module.css");
  let root;
  try {
    root = postcss.parse(req.code);
  } catch (e) {
    return { ok: false, diagnostics: [diag("LLMC101", `Generated stylesheet has a syntax error: ${e.reason ?? e.message}`, e.line)] };
  }
  const classes = new Set(), defined = new Set(), used = new Map();
  root.walkAtRules((r) => {
    if (r.name === "import") diagnostics.push(diag("LLMC104", "Stylesheet imports are not permitted.", r.source.start.line));
    if (!["media", "supports", "keyframes", "layer", "container", "font-face", "import", "property"].includes(r.name))
      diagnostics.push(diag("LLMC205", `Unsupported at-rule \`@${r.name}\`.`, r.source.start.line));
  });
  root.walkRules((r) => {
    if (r.parent?.type === "atrule" && r.parent.name === "keyframes") return;
    const line = r.source.start.line;
    for (const sel of r.selectors) {
      const bare = sel.replace(/\[[^\]]*\]/g, "").replace(/"[^"]*"|'[^']*'/g, "");
      const found = [...bare.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);
      found.forEach((c) => classes.add(c));
      if (isModule && found.length === 0 && r.parent?.type !== "rule")
        diagnostics.push(diag("LLMC205", `Selector \`${sel}\` is not scoped to a declared class and would leak globally.`, line));
      if (bare.includes(":global")) diagnostics.push(diag("LLMC205", "`:global` is not permitted.", line));
    }
  });
  root.walkDecls((d) => {
    const line = d.source.start.line;
    const inside = d.parent?.type === "rule" || (d.parent?.type === "atrule" && ["font-face", "property"].includes(d.parent.name));
    if (!inside) diagnostics.push(diag("LLMC101", `Declaration \`${d.prop}\` is outside any rule; put it inside a selector such as \`:root\`.`, line));
    if (d.prop.startsWith("--")) defined.add(d.prop);
    if (d.prop === "composes") diagnostics.push(diag("LLMC205", "`composes` is not permitted.", line));
    for (const m of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) if (!used.has(m[1])) used.set(m[1], line);
    if (/url\(\s*['"]?(?!data:|#)/i.test(d.value)) diagnostics.push(diag("LLMC104", "External resources are not permitted in stylesheets.", line));
  });
  const wantClass = req.module.exports.filter((e) => e.kind === "css-class").map((e) => e.name);
  const wantVar = req.module.exports.filter((e) => e.kind === "css-custom-property").map((e) => e.name);
  for (const c of wantClass) if (!classes.has(c)) diagnostics.push(diag("LLMC201", `Declared class \`.${c}\` is missing from the generated stylesheet.`));
  for (const v of wantVar) if (!defined.has(v)) diagnostics.push(diag("LLMC201", `Declared custom property \`${v}\` is missing from the generated stylesheet.`));
  for (const c of classes) if (!wantClass.includes(c)) diagnostics.push(diag("LLMC202", `Stylesheet defines \`.${c}\`, which is not declared in its contract.`));
  for (const v of defined) if (!wantVar.includes(v)) diagnostics.push(diag("LLMC202", `Stylesheet defines \`${v}\`, which is not declared in its contract.`));
  for (const [v, line] of used) {
    if (!defined.has(v) && !req.cssVariables.includes(v))
      diagnostics.push(diag("LLMC205", `Stylesheet uses \`${v}\`, which no imported contract provides.`, line));
  }
  const code = await prettier.format(req.code, { ...PRETTIER_OPTIONS, parser: "css" });
  if (diagnostics.length) return { ok: false, code, diagnostics };
  const body = isModule
    ? `declare const styles: {\n${[...wantClass].sort().map((c) => `  readonly ${JSON.stringify(c)}: string;\n`).join("")}};\nexport default styles;\n`
    : "export {};\n";
  return { ok: true, code, companions: { [`${req.module.output}.d.ts`]: `// Compiler-owned declarations for ${req.module.id}.\n${body}` }, declarations: {}, diagnostics };
}

function project(req) {
  const files = req.files.filter((f) => /\.tsx?$/.test(f)).map((f) => path.join(req.root, f));
  const program = ts.createProgram(files, COMPILER_OPTIONS);
  const diagnostics = ts.getPreEmitDiagnostics(program).map((d) => ({
    ...diag("LLMC204", `TS${d.code}: ${flat(d.messageText)}`, d.file && lineOf(d.file, d.start)),
    file: d.file ? path.relative(req.root, d.file.fileName) : null,
  }));
  return { ok: diagnostics.length === 0, diagnostics };
}

async function main() {
  let input = "";
  for await (const chunk of process.stdin) input += chunk;
  const req = JSON.parse(input);
  const result = req.op === "project" ? project(req)
    : isCss(req.module.output) ? await cssModule(req) : await typescriptModule(req);
  process.stdout.write(JSON.stringify(result));
}

main().catch((e) => {
  process.stderr.write(String(e?.stack ?? e));
  process.exit(1);
});
