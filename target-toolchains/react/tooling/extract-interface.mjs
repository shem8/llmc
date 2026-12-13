// Extracts exported type declarations from a generated module using the
// TypeScript declaration emitter, so implementation details never leak.
import ts from "typescript";

const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });

/** Returns { [exportName]: declaration text } for every `type` export. */
export function extractTypes(file, code, exports, options, host) {
  const wanted = exports.filter((e) => e.kind === "type").map((e) => e.name);
  if (wanted.length === 0) return {};
  let dts = "";
  const emitOptions = { ...options, noEmit: false, declaration: true, emitDeclarationOnly: true, removeComments: true };
  const program = ts.createProgram([file], emitOptions, host);
  program.emit(program.getSourceFile(file), (_name, text) => { dts = text; }, undefined, true);

  const sf = ts.createSourceFile("module.d.ts", dts, ts.ScriptTarget.Latest, true);
  const declared = new Map();
  for (const st of sf.statements) {
    if (ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st)) {
      const text = printer.printNode(ts.EmitHint.Unspecified, st, sf)
        .replace(/^(export )?(declare )?/, "")
        .replace(/;?\s*$/, ts.isTypeAliasDeclaration(st) ? ";" : "");
      declared.set(st.name.text, text);
    }
  }
  const out = {};
  for (const name of wanted) {
    // Pull in private helper types the public declaration refers to.
    const parts = [], seen = new Set();
    const add = (n) => {
      if (seen.has(n) || !declared.has(n)) return;
      seen.add(n);
      const text = declared.get(n);
      for (const id of new Set(text.match(/[A-Za-z_$][\w$]*/g))) if (!wanted.includes(id)) add(id);
      parts.push((wanted.includes(n) ? "export " : "") + text);
    };
    add(name);
    out[name] = parts.join("\n");
  }
  return out;
}
