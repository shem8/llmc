use crate::diagnostics::{Diagnostic, Result};
use crate::spec::{ModuleId, Specification};
use petgraph::{algo::tarjan_scc, graphmap::DiGraphMap};
use std::collections::{BTreeMap, BTreeSet};

/// Validated, acyclic dependency graph with deterministic iteration order.
#[derive(Debug, Clone)]
pub struct DependencyGraph {
    specs: BTreeMap<ModuleId, Specification>,
    consumers: BTreeMap<ModuleId, BTreeSet<ModuleId>>,
    order: Vec<ModuleId>,
}

impl DependencyGraph {
    pub fn build(specs: Vec<Specification>) -> Result<Self> {
        let mut errors = Vec::new();
        let mut by_id: BTreeMap<ModuleId, Specification> = BTreeMap::new();
        let mut outputs: BTreeMap<String, ModuleId> = BTreeMap::new();
        for spec in specs {
            let err = |code, m: String| Diagnostic::error(code, "dependency graph", m).spec(&spec.path).module(spec.id());
            if let Some(first) = by_id.get(spec.id()) {
                errors.push(err("LLMC003", format!("Module ID `{}` is already declared by {}.", spec.id(), first.path)));
                continue;
            }
            // Case-folded: two paths differing only by case collide on macOS and Windows.
            if let Some(first) = outputs.insert(spec.output().to_lowercase(), spec.id().clone()) {
                errors.push(err("LLMC004", format!("Output `{}` is already produced by `{first}`.", spec.output())));
            }
            by_id.insert(spec.id().clone(), spec);
        }

        let mut consumers: BTreeMap<_, BTreeSet<_>> = by_id.keys().map(|k| (k.clone(), BTreeSet::new())).collect();
        let mut pending: BTreeMap<ModuleId, usize> = BTreeMap::new();
        for (id, spec) in &by_id {
            let mut unique = BTreeSet::new();
            for dep in &spec.metadata.imports {
                let err = |code, m: String| Diagnostic::error(code, "dependency graph", m).spec(&spec.path).module(id);
                if !unique.insert(dep) {
                    errors.push(err("LLMC002", format!("`{dep}` is imported more than once.")));
                } else if let Some(set) = consumers.get_mut(dep) {
                    set.insert(id.clone());
                } else {
                    let near = nearest(dep.as_str(), by_id.keys().map(ModuleId::as_str));
                    let d = err("LLMC005", format!("Imported module `{dep}` does not exist."));
                    errors.push(match near {
                        Some(n) => d.help(format!("Did you mean `{n}`?")),
                        None => d,
                    });
                }
            }
            pending.insert(id.clone(), unique.len());
        }
        if !errors.is_empty() {
            return Err(errors.into());
        }

        // Kahn's algorithm; the ordered set gives lexicographic tie-breaking.
        let mut ready: BTreeSet<ModuleId> = pending.iter().filter(|(_, n)| **n == 0).map(|(k, _)| k.clone()).collect();
        let mut order = Vec::with_capacity(by_id.len());
        while let Some(id) = ready.pop_first() {
            for c in &consumers[&id] {
                let n = pending.get_mut(c).expect("consumer is a known module");
                *n -= 1;
                if *n == 0 {
                    ready.insert(c.clone());
                }
            }
            order.push(id);
        }
        if order.len() != by_id.len() {
            return Err(cycles(&by_id).into());
        }
        Ok(DependencyGraph { specs: by_id, consumers, order })
    }

    /// Dependencies first; ties broken lexicographically.
    pub fn order(&self) -> &[ModuleId] {
        &self.order
    }
    pub fn get(&self, id: &ModuleId) -> Option<&Specification> {
        self.specs.get(id)
    }
    pub fn specs(&self) -> impl Iterator<Item = &Specification> {
        self.specs.values()
    }
    pub fn consumers(&self, id: &ModuleId) -> impl Iterator<Item = &ModuleId> {
        self.consumers.get(id).into_iter().flatten()
    }
    /// `start` plus everything that transitively imports it.
    pub fn affected_by(&self, start: &ModuleId) -> BTreeSet<ModuleId> {
        self.closure(start, |id| self.consumers(id).cloned().collect())
    }
    /// `start` plus everything it transitively imports.
    pub fn dependencies_of(&self, start: &ModuleId) -> BTreeSet<ModuleId> {
        self.closure(start, |id| self.specs[id].metadata.imports.clone())
    }
    fn closure(&self, start: &ModuleId, next: impl Fn(&ModuleId) -> Vec<ModuleId>) -> BTreeSet<ModuleId> {
        let mut seen = BTreeSet::new();
        let mut stack = vec![start.clone()];
        while let Some(id) = stack.pop() {
            if seen.insert(id.clone()) {
                stack.extend(next(&id));
            }
        }
        seen
    }

    pub fn to_dot(&self) -> String {
        let mut out = String::from("digraph llmc {\n  rankdir=LR;\n  node [shape=box, fontname=\"monospace\"];\n");
        for (id, s) in &self.specs {
            out.push_str(&format!("  \"{id}\" [label=\"{id}\\n({})\"];\n", s.kind().as_str()));
        }
        for (id, s) in &self.specs {
            for dep in s.metadata.imports.iter().collect::<BTreeSet<_>>() {
                out.push_str(&format!("  \"{id}\" -> \"{dep}\";\n"));
            }
        }
        out + "}\n"
    }

    pub fn to_json(&self) -> serde_json::Value {
        let modules: Vec<_> = self
            .order
            .iter()
            .map(|id| {
                let s = &self.specs[id];
                serde_json::json!({
                    "id": id, "type": s.kind(), "output": s.output(), "spec": s.path,
                    "imports": s.metadata.imports, "consumers": self.consumers[id],
                })
            })
            .collect();
        serde_json::json!({ "order": self.order, "modules": modules })
    }
}

fn cycles(specs: &BTreeMap<ModuleId, Specification>) -> Vec<Diagnostic> {
    let mut g: DiGraphMap<&str, ()> = DiGraphMap::new();
    for (id, s) in specs {
        for dep in &s.metadata.imports {
            g.add_edge(id.as_str(), dep.as_str(), ());
        }
    }
    let mut groups: Vec<Vec<&str>> = tarjan_scc(&g)
        .into_iter()
        .filter(|c| c.len() > 1 || g.contains_edge(c[0], c[0]))
        .map(|mut c| {
            c.sort();
            c
        })
        .collect();
    groups.sort();
    groups
        .into_iter()
        .map(|c| {
            let first = &specs[&ModuleId::from(c[0])];
            Diagnostic::error("LLMC006", "dependency graph", format!("Circular imports between: {}.", c.join(", ")))
                .spec(&first.path)
                .module(first.id())
                .help("Move the shared contract into a module that both sides can import.")
        })
        .collect()
}

fn nearest<'a>(wanted: &str, names: impl Iterator<Item = &'a str>) -> Option<&'a str> {
    let tail = |s: &str| s.rsplit('/').next().unwrap_or(s).replace(['-', '_'], "").to_lowercase();
    names.into_iter().find(|n| tail(n) == tail(wanted))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::spec::parse;

    fn spec(id: &str, imports: &[&str]) -> Specification {
        let text = format!(
            "---\nid: {id}\ntype: model\noutput: {id}.ts\nimports: [{}]\nexports: [{{name: T, kind: type}}]\n---\nbody",
            imports.join(", ")
        );
        parse(&format!("spec/{id}.md"), &text).unwrap()
    }
    fn code(specs: Vec<Specification>) -> String {
        DependencyGraph::build(specs).unwrap_err().into_diagnostics()[0].code.clone()
    }

    #[test]
    fn order_is_topological_and_independent_of_input_order() {
        let mut specs = vec![spec("d", &["b", "c"]), spec("c", &["a"]), spec("b", &["a"]), spec("a", &[]), spec("z", &[])];
        let a = DependencyGraph::build(specs.clone()).unwrap();
        specs.reverse();
        let b = DependencyGraph::build(specs).unwrap();
        assert_eq!(a.order(), b.order());
        assert_eq!(a.order().iter().map(ModuleId::as_str).collect::<Vec<_>>(), ["a", "b", "c", "d", "z"]);
    }

    #[test]
    fn closures() {
        let g = DependencyGraph::build(vec![spec("a", &[]), spec("b", &["a"]), spec("c", &["b"]), spec("x", &[])]).unwrap();
        assert_eq!(g.affected_by(&"a".into()).len(), 3);
        assert_eq!(g.dependencies_of(&"b".into()).len(), 2);
    }

    #[test]
    fn rejects_invalid_graphs() {
        assert_eq!(code(vec![spec("a", &[]), spec("a", &[])]), "LLMC003");
        assert_eq!(code(vec![spec("a", &[]), spec("A", &[])]), "LLMC004");
        assert_eq!(code(vec![spec("a", &["nope"])]), "LLMC005");
        assert_eq!(code(vec![spec("a", &["b"]), spec("b", &["a"])]), "LLMC006");
        assert_eq!(code(vec![spec("a", &["a"])]), "LLMC006");
    }
}
