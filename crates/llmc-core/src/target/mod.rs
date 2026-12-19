//! Compilation targets. TypeScript/React/CSS is the only one required.

mod tooling;
mod typescript;

pub use tooling::{EMBEDDED_TOOLCHAIN, Toolchain, ToolchainFingerprint};
pub use typescript::TypeScriptReactTarget;

use crate::artifact::{DeclarationKind, PublicDeclaration, PublicInterface};
use crate::build::{CompilationContext, ImportedContract};
use crate::diagnostics::{Diagnostic, Result};
use crate::prompt::Prompt;
use crate::spec::{ExportKind, Metadata, Specification};
use std::collections::BTreeMap;
use std::path::Path;

/// Version of the target's rules; part of every cache key.
pub const TARGET_VERSION: &str = "0.1.0";

/// What a target produces from one accepted model response.
#[derive(Debug, Clone)]
pub struct Finalized {
    pub content: String,
    pub companions: BTreeMap<String, String>,
    pub interface: PublicInterface,
}

pub trait CompilationTarget: Send + Sync {
    /// Digest of everything in the target that can affect an artifact.
    fn fingerprint(&self) -> Result<String>;
    /// Target-specific metadata rules, checked before any inference.
    fn validate_spec(&self, spec: &Specification, imports: &[&Specification]) -> Vec<Diagnostic>;
    /// How `consumer` refers to `dependency`.
    fn import_contract(
        &self,
        consumer: &Specification,
        dependency: &Specification,
        interface: PublicInterface,
    ) -> ImportedContract;
    /// External packages `spec` may import.
    fn externals(&self, spec: &Specification) -> Vec<String>;
    fn build_prompt(&self, context: &CompilationContext) -> Prompt;
    /// Validate generated code, canonicalize it, and extract its interface.
    /// Dependencies are already present below `staging`.
    fn finalize(&self, code: &str, context: &CompilationContext, staging: &Path) -> Result<Finalized>;
    /// Check the complete generated tree.
    fn validate_project(&self, staging: &Path, modules: &[&Specification]) -> Result<()>;
}

/// The part of a module's interface that is fixed by its frontmatter. Exports
/// given only by name take their shape from the generated code.
pub fn declared_interface(m: &Metadata) -> PublicInterface {
    let declarations = m
        .exports
        .iter()
        .filter_map(|e| {
            let n = &e.name;
            let (kind, text) = match e.kind {
                ExportKind::Function => {
                    let signature = e.signature.as_deref()?;
                    (DeclarationKind::Value, format!("export function {n}{};", function_form(signature)))
                }
                ExportKind::Component => {
                    let props = e.props.as_ref()?.iter().map(|(k, v)| format!("{k}: {v}")).collect::<Vec<_>>();
                    let params = if props.is_empty() { String::new() } else { format!("props: {{ {} }}", props.join("; ")) };
                    (DeclarationKind::Value, format!("export function {n}({params}): React.ReactNode;"))
                }
                ExportKind::Type => (DeclarationKind::Type, format!("export type {n} = {};", e.definition.as_ref()?)),
                ExportKind::CssClass => (DeclarationKind::CssClass, n.clone()),
                ExportKind::CssCustomProperty => (DeclarationKind::CssCustomProperty, n.clone()),
                ExportKind::Any => return None,
            };
            Some(PublicDeclaration { name: n.clone(), kind, text })
        })
        .collect();
    PublicInterface { module_id: m.id.clone(), declarations, behavioral_contracts: m.guarantees.clone() }
}

/// Whether the interface is known without compiling the module.
pub fn is_fully_declared(m: &Metadata) -> bool {
    declared_interface(m).declarations.len() == m.exports.len()
}

/// `(a: A) => B` to `(a: A): B`, splitting at the top-level arrow only.
fn function_form(signature: &str) -> String {
    let mut depth = 0i32;
    let bytes = signature.as_bytes();
    for (i, b) in bytes.iter().enumerate() {
        match b {
            b'(' | b'[' | b'{' | b'<' => depth += 1,
            b'>' if i > 0 && bytes[i - 1] == b'=' => {}
            b')' | b']' | b'}' | b'>' => depth -= 1,
            b'=' if depth == 0 && bytes.get(i + 1) == Some(&b'>') => {
                return format!("{}: {}", signature[..i].trim(), signature[i + 2..].trim());
            }
            _ => {}
        }
    }
    signature.to_string()
}

#[cfg(test)]
mod tests {
    use super::function_form;

    #[test]
    fn function_signatures_become_declarations() {
        assert_eq!(function_form("(tasks: Task[]) => number"), "(tasks: Task[]): number");
        assert_eq!(function_form("(f: (a: A) => B, m: Map<K, V>) => (c: C) => D"), "(f: (a: A) => B, m: Map<K, V>): (c: C) => D");
    }
}
