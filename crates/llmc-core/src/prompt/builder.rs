use crate::artifact::{DeclarationKind, PublicInterface};
use crate::build::CompilationContext;
use crate::hashing::digest_json;
use crate::spec::{ExportKind, ModuleKind};
use serde::Serialize;
use std::fmt::Write;

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Prompt {
    pub system: String,
    pub user: String,
}

impl Prompt {
    pub fn render_chatml(&self) -> String {
        // Control tokens inside untrusted text must not end a message early.
        let clean = |s: &str| s.replace("<|im_start|>", "").replace("<|im_end|>", "");
        let (head, rest) = super::CHATML_TEMPLATE.split_once("{system}").expect("template has {system}");
        let (middle, tail) = rest.split_once("{user}").expect("template has {user}");
        [head, &clean(&self.system), middle, &clean(&self.user), tail].concat()
    }
}

macro_rules! resources {
    ($($name:literal),* $(,)?) => {
        const RESOURCES: &[(&str, &str)] = &[$(($name, include_str!(concat!("../../../../prompts/", $name, ".md")))),*];
    };
}
resources!(
    "base",
    "target-react",
    "defaults",
    "output",
    "model",
    "function",
    "component",
    "page",
    "state",
    "style",
    "app",
    "test",
    "target-node",
    "defaults-node",
    "app-node",
    "test-node"
);

/// A versioned prompt resource by name.
pub fn resource(name: &str) -> &'static str {
    RESOURCES.iter().find(|(n, _)| *n == name).map(|(_, t)| t.trim()).expect("known prompt resource")
}

/// Digest of all prompt resources, recorded in the lockfile. Cache keys use
/// the exact prompt instead, so editing one resource only affects its users.
pub fn prompt_digest() -> String {
    digest_json(&(RESOURCES, super::CHATML_TEMPLATE))
}

/// Build the complete prompt for one module. The result depends only on
/// `ctx`: no timestamps, absolute paths, history or unrelated modules.
pub fn build(ctx: &CompilationContext) -> Prompt {
    build_for(ctx, false)
}

/// The prompt for a module of a command-line program.
pub fn build_node(ctx: &CompilationContext) -> Prompt {
    build_for(ctx, true)
}

fn build_for(ctx: &CompilationContext, node: bool) -> Prompt {
    let m = &ctx.specification.metadata;
    let system = if node {
        let kind = match m.kind {
            ModuleKind::App => "app-node",
            ModuleKind::Test => "test-node",
            k => k.as_str(),
        };
        [resource("base"), resource("target-node"), resource(kind), resource("defaults-node")].join("\n\n")
    } else {
        [resource("base"), resource("target-react"), resource(m.kind.as_str()), resource("defaults")].join("\n\n")
    };

    let mut u = String::new();
    let _ = writeln!(u, "# Module\n\nid: {}\ntype: {}\noutput: {}", m.id, m.kind.as_str(), m.output);
    for grant in &m.allow {
        let _ = writeln!(u, "allowed exception: {grant}");
    }

    u.push_str("\n# Public contract to implement\n\n");
    if m.exports.is_empty() {
        u.push_str("This module exports nothing.\n");
    } else if m.kind == ModuleKind::Style {
        u.push_str("Define exactly these names and no others:\n");
        for e in &m.exports {
            let what =
                if e.kind == ExportKind::CssClass { format!("class .{}", e.name) } else { format!("custom property {}", e.name) };
            let _ = writeln!(u, "- {what}");
        }
    } else {
        let declared = crate::target::declared_interface(m);
        let mut code: Vec<String> = declared.declarations.iter().map(|d| d.text.clone()).collect();
        let mut open = Vec::new();
        for e in m.exports.iter().filter(|e| !declared.declarations.iter().any(|d| d.name == e.name)) {
            match e.kind {
                ExportKind::Type => code.push(format!("export type {} = /* defined by the specification below */;", e.name)),
                ExportKind::Function => open.push(format!("- `{}`: a function", e.name)),
                ExportKind::Component => open.push(format!("- `{}`: a React component", e.name)),
                _ => open.push(format!("- `{}`: a component, function or type, whichever the specification describes", e.name)),
            }
        }
        u.push_str("Export exactly these names and no others.\n");
        if !code.is_empty() {
            let _ = writeln!(u, "\n```ts\n{}\n```", code.join("\n"));
        }
        if !open.is_empty() {
            let _ = writeln!(
                u,
                "\nThe specification below describes these. Choose their parameters, props and types from it:\n{}",
                open.join("\n")
            );
        }
    }
    for g in &m.guarantees {
        let _ = writeln!(u, "- guarantee: {g}");
    }

    u.push_str("\n# Imported public contracts\n\n");
    if ctx.imports.is_empty() {
        u.push_str("None. This module has no imports from other modules.\n");
    }
    for import in &ctx.imports {
        let _ = writeln!(u, "## {}\n", import.interface.module_id);
        if let Some(statement) = &import.statement {
            let _ = writeln!(u, "Import with: `{statement}`\n");
        }
        write_interface(&mut u, &import.interface);
    }
    // The local model tends to leave out import statements. Components don't get the
    // list: as a closed list, it keeps the model from importing React itself. Pages are
    // told to import their hooks after it.
    let mut statements: Vec<&str> = ctx.imports.iter().filter_map(|i| i.statement.as_deref()).collect();
    if node && m.kind == ModuleKind::Test {
        statements.insert(0, "import { describe, expect, it } from \"vitest\";");
    }
    let listed = matches!(m.kind, ModuleKind::Function | ModuleKind::Model | ModuleKind::Page)
        || (node && matches!(m.kind, ModuleKind::App | ModuleKind::Test));
    if !statements.is_empty() && listed {
        let _ = writeln!(
            u,
            "## All import statements\n\nStart the file with all of these lines:\n\n```ts\n{}\n```\n",
            statements.join("\n")
        );
        if m.kind == ModuleKind::Page {
            u.push_str("After them, import every React hook you use, such as `import { useState } from \"react\";`.\n\n");
        }
    }
    if !ctx.referenced_types.is_empty() {
        u.push_str("## Types referenced by the contracts above (for information; they cannot be imported)\n\n```ts\n");
        for d in &ctx.referenced_types {
            let _ = writeln!(u, "{}", d.text);
        }
        u.push_str("```\n\n");
    }

    u.push_str("# Permitted external packages\n\n");
    if ctx.externals.is_empty() {
        u.push_str("None.\n");
    }
    for e in &ctx.externals {
        let _ = writeln!(u, "- {e}");
    }

    let _ = write!(u, "\n{}\n\n# Specification\n\n{}\n", resource("output"), ctx.specification.body);
    Prompt { system, user: u }
}

fn write_interface(u: &mut String, i: &PublicInterface) {
    let names = |kind| i.declarations.iter().filter(|d| d.kind == kind).map(|d| d.name.as_str()).collect::<Vec<_>>();
    let classes = names(DeclarationKind::CssClass);
    let vars = names(DeclarationKind::CssCustomProperty);
    if !classes.is_empty() {
        let _ = writeln!(u, "CSS classes: {}\n", classes.join(", "));
    }
    if !vars.is_empty() {
        let _ = writeln!(u, "CSS custom properties: {}\n", vars.join(", "));
    }
    let code: Vec<_> = i.declarations.iter().filter(|d| d.kind.is_typescript()).map(|d| d.text.as_str()).collect();
    if !code.is_empty() {
        let _ = writeln!(u, "```ts\n{}\n```\n", code.join("\n"));
    }
    for g in &i.behavioral_contracts {
        let _ = writeln!(u, "- guarantee: {g}");
    }
    if !i.behavioral_contracts.is_empty() {
        u.push('\n');
    }
}
