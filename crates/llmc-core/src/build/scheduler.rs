use crate::artifact::{DeclarationKind, PublicDeclaration, PublicInterface};
use crate::graph::DependencyGraph;
use crate::spec::{ModuleId, ModuleKind, Specification};
use crate::target::CompilationTarget;
use std::collections::{BTreeMap, BTreeSet};

pub type Interfaces = BTreeMap<ModuleId, PublicInterface>;

/// A dependency as seen by one consumer.
#[derive(Debug, Clone)]
pub struct ImportedContract {
    pub interface: PublicInterface,
    /// Relative module specifier from the consumer.
    pub specifier: String,
    /// Exact import statement, or `None` if nothing is imported in code.
    pub statement: Option<String>,
    pub is_style: bool,
}

/// Everything the model may know while compiling one module. Nothing else
/// in the project is reachable from here.
#[derive(Debug, Clone)]
pub struct CompilationContext {
    pub specification: Specification,
    pub imports: Vec<ImportedContract>,
    /// Transitive closure of types mentioned by the imported contracts.
    pub referenced_types: Vec<PublicDeclaration>,
    pub externals: Vec<String>,
}

/// Build the context of `spec` from the interfaces of its dependencies.
/// Returns `None` while any direct dependency's interface is unknown.
pub fn context_for(
    spec: &Specification,
    graph: &DependencyGraph,
    interfaces: &Interfaces,
    target: &dyn CompilationTarget,
) -> Option<CompilationContext> {
    let mut imports = Vec::new();
    for dep in &spec.metadata.imports {
        imports.push(target.import_contract(spec, graph.get(dep)?, interfaces.get(dep)?.clone()));
    }
    let referenced_types = if spec.kind() == ModuleKind::Style { Vec::new() } else { type_closure(spec, graph, interfaces) };
    Some(CompilationContext { specification: spec.clone(), imports, referenced_types, externals: target.externals(spec) })
}

fn identifiers(text: &str) -> BTreeSet<&str> {
    text.split(|c: char| !(c.is_alphanumeric() || c == '_' || c == '$')).filter(|s| !s.is_empty()).collect()
}

/// Types that imported contracts mention but the module does not import
/// itself. Only the types actually mentioned are included, so unrelated
/// changes to their modules do not invalidate this one.
fn type_closure(spec: &Specification, graph: &DependencyGraph, interfaces: &Interfaces) -> Vec<PublicDeclaration> {
    let direct: BTreeSet<_> = spec.metadata.imports.iter().collect();
    let mut found: BTreeMap<(ModuleId, String), PublicDeclaration> = BTreeMap::new();
    let mut stack: Vec<(ModuleId, String)> = Vec::new();
    for id in &direct {
        for d in interfaces.get(*id).into_iter().flat_map(|i| &i.declarations).filter(|d| d.kind.is_typescript()) {
            stack.push(((*id).clone(), d.text.clone()));
        }
    }
    while let Some((module, text)) = stack.pop() {
        let Some(owner) = graph.get(&module) else { continue };
        let mentioned = identifiers(&text);
        for dep in &owner.metadata.imports {
            for d in interfaces.get(dep).into_iter().flat_map(|i| &i.declarations) {
                let key = (dep.clone(), d.name.clone());
                if d.kind == DeclarationKind::Type
                    && mentioned.contains(d.name.as_str())
                    && !direct.contains(dep)
                    && !found.contains_key(&key)
                {
                    stack.push((dep.clone(), d.text.clone()));
                    found.insert(key, d.clone());
                }
            }
        }
        // Sibling types of the same transitive module.
        if !direct.contains(&module) {
            for d in interfaces.get(&module).into_iter().flat_map(|i| &i.declarations) {
                let key = (module.clone(), d.name.clone());
                if d.kind == DeclarationKind::Type && mentioned.contains(d.name.as_str()) && !found.contains_key(&key) {
                    stack.push((module.clone(), d.text.clone()));
                    found.insert(key, d.clone());
                }
            }
        }
    }
    found.into_values().collect()
}

/// Modules to evaluate, in compilation order. Selecting one module includes
/// its consumers, and everything any of those depends on.
pub fn select(graph: &DependencyGraph, only: Option<&ModuleId>) -> Vec<ModuleId> {
    let wanted = only.map(|id| graph.affected_by(id).iter().flat_map(|c| graph.dependencies_of(c)).collect::<BTreeSet<_>>());
    graph.order().iter().filter(|id| wanted.as_ref().is_none_or(|w| w.contains(*id))).cloned().collect()
}
