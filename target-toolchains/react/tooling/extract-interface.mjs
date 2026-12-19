// Extracts exported declarations from a generated module using the
// TypeScript declaration emitter, so implementation details never leak.
import ts from "typescript";

const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });

/** Name of each top-level declaration in a declaration file, with its text. */
function topLevel(sf) {
  const out = new Map();
  const add = (name, kind, text) => {
    const prev = out.get(name);
    out.set(name, { kind, texts: [...(prev?.texts ?? []), text] });
  };
  for (const st of sf.statements) {
    const print = () => printer.printNode(ts.EmitHint.Unspecified, st, sf).replace(/^(export )?(declare )?/, "").replace(/;?\s*$/, "");
    if (ts.isInterfaceDeclaration(st)) add(st.name.text, "type", print());
    else if (ts.isTypeAliasDeclaration(st)) add(st.name.text, "type", print() + ";");
    else if (ts.isFunctionDeclaration(st) && st.name) add(st.name.text, "value", print() + ";");
    else if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        if (ts.isIdentifier(d.name)) add(d.name.text, "value", `const ${d.name.text}: ${d.type ? printer.printNode(ts.EmitHint.Unspecified, d.type, sf) : "unknown"};`);
      }
    }
  }
  return out;
}

/**
 * Returns { [exportName]: { kind: "type" | "value", text } } for the wanted
 * exports. Private helper types a declaration refers to come along with it.
 */
export function extractDeclarations(file, code, wanted, options, host) {
  if (wanted.length === 0) return {};
  let dts = "";
  const emitOptions = { ...options, noEmit: false, declaration: true, emitDeclarationOnly: true, removeComments: true };
  const program = ts.createProgram([file], emitOptions, host);
  program.emit(program.getSourceFile(file), (_name, text) => { dts = text; }, undefined, true);
  const declared = topLevel(ts.createSourceFile("module.d.ts", dts, ts.ScriptTarget.Latest, true));
  const exported = new Set(wanted);
  const out = {};
  for (const name of wanted) {
    if (!declared.has(name)) continue;
    const parts = [], seen = new Set();
    const add = (n) => {
      if (seen.has(n) || !declared.has(n)) return;
      seen.add(n);
      const { texts } = declared.get(n);
      for (const id of new Set(texts.join("\n").match(/[A-Za-z_$][\w$]*/g))) if (!exported.has(id) && declared.get(id)?.kind === "type") add(id);
      for (const t of texts) parts.push((n === name ? "export " : "") + t);
    };
    add(name);
    out[name] = { kind: declared.get(name).kind, text: parts.join("\n") };
  }
  return out;
}
