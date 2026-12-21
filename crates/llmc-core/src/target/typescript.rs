use super::*;
use crate::config::Project;
use crate::diagnostics::CompileError;
use crate::hashing::digest_json;
use crate::spec::ModuleKind;
use serde::Deserialize;
use serde_json::json;

/// TypeScript, React and CSS, backed by a pinned conventional toolchain.
pub struct TypeScriptReactTarget {
    toolchain: Toolchain,
    allowed: Vec<String>,
    test_allowed: Vec<String>,
    /// A command-line program instead of a web application.
    node: bool,
}

#[derive(Deserialize)]
struct HelperResult {
    ok: bool,
    #[serde(default)]
    code: String,
    #[serde(default)]
    companions: BTreeMap<String, String>,
    /// Shapes of the exports that the frontmatter names without fixing them.
    #[serde(default)]
    declarations: BTreeMap<String, ExtractedDeclaration>,
    diagnostics: Vec<HelperDiagnostic>,
}

#[derive(Deserialize)]
struct ExtractedDeclaration {
    kind: String,
    text: String,
}

#[derive(Deserialize)]
struct HelperDiagnostic {
    code: String,
    message: String,
    line: Option<u32>,
    hint: Option<String>,
    file: Option<String>,
}

impl TypeScriptReactTarget {
    pub fn new(project: &Project) -> Self {
        TypeScriptReactTarget {
            toolchain: Toolchain::new(project.toolchain_dir()),
            allowed: project.config.dependencies.allowed.clone(),
            test_allowed: project.config.test_dependencies.allowed.clone(),
            node: project.config.target.is_node(),
        }
    }
    pub fn toolchain(&self) -> &Toolchain {
        &self.toolchain
    }
}

fn is_identifier(s: &str) -> bool {
    let mut c = s.chars();
    c.next().is_some_and(|f| f.is_ascii_alphabetic() || f == '_' || f == '$')
        && c.all(|x| x.is_ascii_alphanumeric() || x == '_' || x == '$')
}

/// Relative module specifier from one output path to another.
fn specifier(from: &str, to: &str) -> String {
    let from_dir: Vec<_> = from.split('/').collect();
    let from_dir = &from_dir[..from_dir.len() - 1];
    let to_parts: Vec<_> = to.split('/').collect();
    let common = from_dir.iter().zip(&to_parts[..to_parts.len() - 1]).take_while(|(a, b)| a == b).count();
    let ups = from_dir.len() - common;
    let prefix = if ups == 0 { "./".to_string() } else { "../".repeat(ups) };
    let path = to_parts[common..].join("/");
    let path = path.strip_suffix(".tsx").or_else(|| path.strip_suffix(".ts")).unwrap_or(&path);
    format!("{prefix}{path}")
}

impl CompilationTarget for TypeScriptReactTarget {
    fn fingerprint(&self) -> Result<String> {
        let f = self.toolchain.fingerprint()?;
        Ok(digest_json(&json!([TARGET_VERSION, f.dependency_lock_digest, f.tooling_digest])))
    }

    fn validate_spec(&self, spec: &Specification, imports: &[&Specification]) -> Vec<Diagnostic> {
        use ExportKind as E;
        use ModuleKind as K;
        let m = &spec.metadata;
        let mut out = Vec::new();
        let mut err = |code: &str, msg: String| out.push(Diagnostic::error(code, "metadata", msg).spec(&spec.path).module(&m.id));

        if m.id.as_str().is_empty()
            || !m
                .id
                .as_str()
                .split('/')
                .all(|p| !p.is_empty() && p.chars().all(|c| c.is_ascii_alphanumeric() || "-_.".contains(c)) && p != "..")
        {
            err("LLMC002", format!("`{}` is not a valid module ID.", m.id));
        }
        if !crate::config::is_contained(Path::new(&m.output)) || m.output.contains('\\') {
            err("LLMC007", format!("Output path `{}` must stay inside the generated directory.", m.output));
        }
        if self.node && matches!(m.kind, K::State | K::Component | K::Page | K::Style) {
            err(
                "LLMC009",
                format!(
                    "A command-line program has no {} modules. Use models, functions, tests and the app, which is the program.",
                    m.kind.as_str()
                ),
            );
        }
        let extensions: &[&str] = match m.kind {
            K::Model | K::Function => &[".ts"],
            K::State => &[".tsx", ".ts"],
            K::App if self.node => &[".ts"],
            K::Component | K::Page | K::App => &[".tsx"],
            K::Style => &[".css"],
            K::Test => &[".test.ts", ".test.tsx"],
        };
        let is_test_file = m.output.contains(".test.");
        if !extensions.iter().any(|e| m.output.ends_with(e)) || m.output.ends_with(".d.ts") || (is_test_file && m.kind != K::Test)
        {
            err("LLMC008", format!("A {} module must produce {}, got `{}`.", m.kind.as_str(), extensions.join(" or "), m.output));
        }

        if m.exports.is_empty() && !matches!(m.kind, K::Test) && !(m.kind == K::Style && !m.output.ends_with(".module.css")) {
            err("LLMC009", "Module declares no exports, so nothing could use it.".into());
        }
        let mut names = std::collections::BTreeSet::new();
        for e in &m.exports {
            let n = &e.name;
            if !names.insert(n) {
                err("LLMC009", format!("Export `{n}` is declared more than once."));
            }
            let allowed = match m.kind {
                K::Model => matches!(e.kind, E::Type),
                K::Function => matches!(e.kind, E::Function | E::Type | E::Any),
                K::Style => matches!(e.kind, E::CssClass | E::CssCustomProperty),
                K::Test => false,
                K::State | K::Component | K::Page | K::App => matches!(e.kind, E::Component | E::Function | E::Type | E::Any),
            };
            if !allowed {
                err("LLMC009", format!("A {} module cannot export `{n}` of this kind.", m.kind.as_str()));
                continue;
            }
            let valid_name = match e.kind {
                E::CssClass => is_identifier(n),
                E::CssCustomProperty => n
                    .strip_prefix("--")
                    .is_some_and(|r| !r.is_empty() && r.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')),
                _ => is_identifier(n),
            };
            if !valid_name {
                err("LLMC009", format!("`{n}` is not a valid name for this kind of export."));
            }
            if e.signature.as_deref().is_some_and(|s| !s.contains("=>")) {
                err("LLMC009", format!("The signature of `{n}` must be a function type such as \"(id: string) => void\"."));
            }
            if (e.signature.is_some() && e.kind != E::Function)
                || (e.props.is_some() && e.kind != E::Component)
                || (e.definition.is_some() && e.kind != E::Type)
            {
                err("LLMC009", format!("Export `{n}` has a field that does not apply to its kind."));
            }
        }
        for a in &m.allow {
            if a != "inline-styles" {
                err("LLMC009", format!("Unknown exception `{a}` in `allow`; the only one is `inline-styles`."));
            }
        }
        for x in m.externals.iter().flatten() {
            let pool = if m.kind == K::Test { &self.test_allowed } else { &self.allowed };
            if !pool.contains(x) {
                err("LLMC104", format!("External dependency `{x}` is not permitted by compiler.toml."));
            }
        }
        for dep in imports {
            if dep.kind() == K::Test {
                err("LLMC009", format!("Test module `{}` cannot be imported.", dep.id()));
            }
            if m.kind == K::Style && dep.kind() != K::Style {
                err("LLMC009", format!("A style module can only import other style modules, not `{}`.", dep.id()));
            }
            if m.kind != K::Test && m.kind != K::App && dep.kind() == K::App {
                err("LLMC009", format!("Application module `{}` cannot be imported.", dep.id()));
            }
        }
        out
    }

    fn import_contract(
        &self,
        consumer: &Specification,
        dependency: &Specification,
        interface: PublicInterface,
    ) -> ImportedContract {
        let specifier = specifier(consumer.output(), dependency.output());
        let statement = if consumer.kind() == ModuleKind::Style {
            None
        } else if dependency.kind() == ModuleKind::Style {
            Some(if dependency.output().ends_with(".module.css") {
                format!("import styles from \"{specifier}\";")
            } else {
                format!("import \"{specifier}\";")
            })
        } else {
            let names: Vec<_> = interface
                .declarations
                .iter()
                .map(|d| if d.kind == DeclarationKind::Type { format!("type {}", d.name) } else { d.name.clone() })
                .collect();
            Some(format!("import {{ {} }} from \"{specifier}\";", names.join(", ")))
        };
        ImportedContract { interface, specifier, statement, is_style: dependency.kind() == ModuleKind::Style }
    }

    /// Pure module kinds get no external packages unless they ask for them.
    fn externals(&self, spec: &Specification) -> Vec<String> {
        let m = &spec.metadata;
        if let Some(explicit) = &m.externals {
            return explicit.clone();
        }
        match m.kind {
            ModuleKind::Model | ModuleKind::Function | ModuleKind::Style => Vec::new(),
            ModuleKind::Test => self.test_allowed.clone(),
            _ => self.allowed.clone(),
        }
    }

    fn build_prompt(&self, context: &CompilationContext) -> Prompt {
        if self.node { crate::prompt::build_node(context) } else { crate::prompt::build(context) }
    }

    fn finalize(&self, code: &str, ctx: &CompilationContext, staging: &Path) -> Result<Finalized> {
        let m = &ctx.specification.metadata;
        let css_variables: Vec<_> = ctx
            .imports
            .iter()
            .flat_map(|i| &i.interface.declarations)
            .filter(|d| d.kind == DeclarationKind::CssCustomProperty)
            .map(|d| &d.name)
            .collect();
        let imports: Vec<_> = ctx
            .imports
            .iter()
            .filter(|i| i.statement.is_some())
            .map(|i| {
                let d = &i.interface.declarations;
                json!({
                    "module": i.interface.module_id, "specifier": i.specifier, "css": i.is_style,
                    "names": d.iter().map(|d| &d.name).collect::<Vec<_>>(),
                    "types": d.iter().filter(|d| d.kind == DeclarationKind::Type).map(|d| &d.name).collect::<Vec<_>>(),
                })
            })
            .collect();
        let request = json!({
            "op": "module", "root": staging, "module": m, "code": code, "imports": imports,
            "externals": ctx.externals, "cssVariables": css_variables, "node": self.node,
        });
        let r: HelperResult = self.toolchain.helper("validate.mjs", &request)?;
        if !r.ok {
            let diagnostics: Vec<_> = r
                .diagnostics
                .into_iter()
                .map(|d| {
                    let at = d.line.map_or(m.output.clone(), |l| format!("{}:{l}", m.output));
                    let e = Diagnostic::error(&d.code, "artifact validation", d.message)
                        .spec(&ctx.specification.path)
                        .module(&m.id)
                        .artifact(at);
                    match d.hint {
                        Some(h) => e.help(h),
                        None => e,
                    }
                })
                .collect();
            return Err(diagnostics.into());
        }
        // Declared contracts are authoritative; the shapes of exports that are
        // only named are taken from the generated code, in frontmatter order.
        let mut interface = declared_interface(m);
        let declared = std::mem::take(&mut interface.declarations);
        for e in &m.exports {
            if let Some(d) = declared.iter().find(|d| d.name == e.name) {
                interface.declarations.push(d.clone());
            } else if let Some(x) = r.declarations.get(&e.name) {
                let kind = if x.kind == "type" { DeclarationKind::Type } else { DeclarationKind::Value };
                interface.declarations.push(PublicDeclaration { name: e.name.clone(), kind, text: x.text.clone() });
            } else {
                return Err(Diagnostic::error(
                    "LLMC201",
                    "interface extraction",
                    format!("No declaration was emitted for `{}`.", e.name),
                )
                .spec(&ctx.specification.path)
                .module(&m.id)
                .into());
            }
        }
        Ok(Finalized { content: r.code, companions: r.companions, interface })
    }

    fn validate_project(&self, staging: &Path, modules: &[&Specification]) -> Result<()> {
        let files: Vec<_> = modules.iter().map(|s| s.output()).collect();
        let r: HelperResult =
            self.toolchain.helper("validate.mjs", &json!({ "op": "project", "root": staging, "files": files }))?;
        if r.ok {
            return Ok(());
        }
        let diagnostics: Vec<_> = r
            .diagnostics
            .into_iter()
            .map(|d| {
                let mut e = Diagnostic::error(&d.code, "project type checking", d.message);
                if let Some(file) = d.file {
                    if let Some(s) = modules.iter().find(|s| s.output() == file) {
                        e = e.spec(&s.path).module(s.id());
                    }
                    e = e.artifact(d.line.map_or(file.clone(), |l| format!("{file}:{l}")));
                }
                e
            })
            .collect();
        Err(CompileError::Diagnostics(diagnostics))
    }
}

#[cfg(test)]
mod tests {
    use super::specifier;

    #[test]
    fn relative_specifiers() {
        assert_eq!(specifier("functions/a.ts", "models/task.ts"), "../models/task");
        assert_eq!(specifier("App.tsx", "pages/Home.tsx"), "./pages/Home");
        assert_eq!(specifier("a/b/c.tsx", "a/s/x.module.css"), "../s/x.module.css");
        assert_eq!(specifier("a/b.ts", "a/c.ts"), "./c");
    }
}
