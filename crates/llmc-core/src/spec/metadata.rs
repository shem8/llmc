//! Typed YAML frontmatter.

use indexmap::IndexMap;
use serde::{Deserialize, Serialize};
use std::fmt;

#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(transparent)]
pub struct ModuleId(pub String);

impl ModuleId {
    pub fn as_str(&self) -> &str {
        &self.0
    }
}
impl fmt::Display for ModuleId {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}
impl From<&str> for ModuleId {
    fn from(s: &str) -> Self {
        ModuleId(s.into())
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ModuleKind {
    Model,
    Function,
    State,
    Component,
    Page,
    Style,
    App,
    Test,
}

impl ModuleKind {
    pub fn as_str(self) -> &'static str {
        match self {
            ModuleKind::Model => "model",
            ModuleKind::Function => "function",
            ModuleKind::State => "state",
            ModuleKind::Component => "component",
            ModuleKind::Page => "page",
            ModuleKind::Style => "style",
            ModuleKind::App => "app",
            ModuleKind::Test => "test",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum ExportKind {
    Type,
    Function,
    Component,
    CssClass,
    CssCustomProperty,
    /// A component, function or type, whichever the specification describes;
    /// its kind and shape are taken from the generated code.
    Any,
}

/// One declared element of a module's public contract.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ExportContract {
    pub name: String,
    pub kind: ExportKind,
    /// Function type, e.g. `(tasks: Task[]) => number`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub signature: Option<String>,
    /// Component props in declaration order; a trailing `?` marks optional.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub props: Option<IndexMap<String, String>>,
    /// Exact structural definition for a `type` export. Without it the type
    /// is inferred from the generated declaration.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub definition: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Metadata {
    pub id: ModuleId,
    #[serde(rename = "type")]
    pub kind: ModuleKind,
    pub output: String,
    pub imports: Vec<ModuleId>,
    pub exports: Vec<ExportContract>,
    /// Public behavioral guarantees that consumers may rely on.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub guarantees: Vec<String>,
    /// Explicitly granted exceptions to the language defaults.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub allow: Vec<String>,
    /// Narrows the project's external dependencies for this module.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub externals: Option<Vec<String>>,
}

/// Frontmatter as written. Everything except `imports` and `exports` can
/// usually be left out: it follows from where the file is.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub(crate) struct RawMetadata {
    #[serde(default)]
    id: Option<ModuleId>,
    #[serde(default, rename = "type")]
    kind: Option<ModuleKind>,
    #[serde(default)]
    output: Option<String>,
    #[serde(default)]
    imports: Vec<ModuleId>,
    #[serde(default)]
    exports: Option<Vec<RawExport>>,
    #[serde(default)]
    guarantees: Vec<String>,
    #[serde(default)]
    allow: Vec<String>,
    #[serde(default)]
    externals: Option<Vec<String>>,
    /// Names the body declares, used when there is no `exports` field.
    #[serde(skip)]
    declared: Vec<String>,
}

/// An export is a bare name, or a full contract with an exact TypeScript shape.
#[derive(Debug, Deserialize)]
#[serde(untagged)]
enum RawExport {
    Name(String),
    Full(ExportContract),
}

impl RawMetadata {
    /// Add imports the body names with `@` mentions, after those in the header.
    pub(crate) fn mention(&mut self, ids: Vec<String>) {
        for id in ids {
            if !self.imports.iter().any(|i| i.as_str() == id) {
                self.imports.push(ModuleId(id));
            }
        }
    }

    /// Exports the body declares by starting a line with their name in code font.
    pub(crate) fn declare(&mut self, names: Vec<String>) {
        self.declared = names;
    }

    /// Fill in what the file leaves out. `default_id` is the file's path below
    /// the specification directory, without `.md`.
    pub(crate) fn resolve(self, default_id: &str) -> Result<Metadata, String> {
        let id = self.id.unwrap_or_else(|| ModuleId(default_id.to_string()));
        let (dir, name) = match id.as_str().rsplit_once('/') {
            Some((d, n)) => (Some(d), n),
            None => (None, id.as_str()),
        };
        let kind = match self.kind {
            Some(k) => k,
            None => kind_of(id.as_str()).ok_or_else(|| {
                format!(
                    "Cannot tell what kind of module `{id}` is from its folder. Put it in models, functions, state, components, pages, styles or tests, or add `type:`."
                )
            })?,
        };
        let listed = match self.exports {
            Some(list) => Some(list),
            None if !self.declared.is_empty() && !matches!(kind, ModuleKind::Test | ModuleKind::App) => {
                Some(self.declared.into_iter().map(RawExport::Name).collect())
            }
            None => None,
        };
        let exports: Vec<ExportContract> = match listed {
            Some(list) => list
                .into_iter()
                .map(|e| match e {
                    RawExport::Full(c) => c,
                    RawExport::Name(n) => {
                        let kind = match kind {
                            ModuleKind::Model => ExportKind::Type,
                            ModuleKind::Style if n.starts_with("--") => ExportKind::CssCustomProperty,
                            ModuleKind::Style => ExportKind::CssClass,
                            _ => ExportKind::Any,
                        };
                        ExportContract { name: n, kind, signature: None, props: None, definition: None }
                    }
                })
                .collect(),
            None => match kind {
                ModuleKind::Model => vec![named(pascal(name), ExportKind::Type)],
                ModuleKind::Function => vec![named(camel(name), ExportKind::Function)],
                ModuleKind::Component | ModuleKind::Page | ModuleKind::App => vec![named(pascal(name), ExportKind::Component)],
                _ => Vec::new(),
            },
        };
        let output = match self.output {
            Some(o) => o,
            None => {
                let single = match (kind, exports.as_slice()) {
                    (ModuleKind::Function | ModuleKind::Component | ModuleKind::Page, [only]) => Some(only.name.clone()),
                    _ => None,
                };
                let file = match kind {
                    ModuleKind::Model => format!("{}.ts", camel(name)),
                    ModuleKind::Function => format!("{}.ts", single.unwrap_or_else(|| camel(name))),
                    ModuleKind::Component | ModuleKind::Page => format!("{}.tsx", single.unwrap_or_else(|| pascal(name))),
                    ModuleKind::State => format!("{}.tsx", pascal(name)),
                    ModuleKind::App => format!("{}.tsx", pascal(name)),
                    ModuleKind::Style if exports.iter().any(|e| e.kind == ExportKind::CssClass) => format!("{name}.module.css"),
                    ModuleKind::Style => format!("{name}.css"),
                    ModuleKind::Test => {
                        let renders = self.imports.iter().any(|i| {
                            matches!(
                                kind_of(i.as_str()),
                                Some(ModuleKind::Component | ModuleKind::Page | ModuleKind::State | ModuleKind::App)
                            )
                        });
                        if renders { format!("{}.test.tsx", pascal(name)) } else { format!("{}.test.ts", camel(name)) }
                    }
                };
                match dir {
                    Some(d) => format!("{d}/{file}"),
                    None => file,
                }
            }
        };
        Ok(Metadata {
            id,
            kind,
            output,
            imports: self.imports,
            exports,
            guarantees: self.guarantees,
            allow: self.allow,
            externals: self.externals,
        })
    }
}

fn named(name: String, kind: ExportKind) -> ExportContract {
    ExportContract { name, kind, signature: None, props: None, definition: None }
}

/// The module kind that a module ID's folder stands for.
pub fn kind_of(id: &str) -> Option<ModuleKind> {
    if id == "app" {
        return Some(ModuleKind::App);
    }
    Some(match id.split('/').next()? {
        "models" => ModuleKind::Model,
        "functions" => ModuleKind::Function,
        "state" => ModuleKind::State,
        "components" => ModuleKind::Component,
        "pages" => ModuleKind::Page,
        "styles" => ModuleKind::Style,
        "tests" => ModuleKind::Test,
        _ => return None,
    })
}

fn words(s: &str) -> impl Iterator<Item = &str> {
    s.split(['-', '_', '.', ' ']).filter(|w| !w.is_empty())
}

fn capitalize(w: &str) -> String {
    let mut c = w.chars();
    c.next().map(|f| f.to_ascii_uppercase().to_string() + c.as_str()).unwrap_or_default()
}

/// `task-card` to `TaskCard`.
pub fn pascal(s: &str) -> String {
    words(s).map(capitalize).collect()
}

/// `filter-tasks` to `filterTasks`.
pub fn camel(s: &str) -> String {
    let p = pascal(s);
    let mut c = p.chars();
    c.next().map(|f| f.to_ascii_lowercase().to_string() + c.as_str()).unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn resolve(yaml: &str, id: &str) -> Metadata {
        serde_yaml_ng::from_str::<RawMetadata>(yaml).unwrap().resolve(id).unwrap()
    }

    #[test]
    fn the_folder_and_file_name_give_the_type_and_output() {
        let cases = [
            ("{}", "models/task-view", "models/taskView.ts"),
            ("{}", "functions/filter-tasks", "functions/filterTasks.ts"),
            ("{}", "components/task-card", "components/TaskCard.tsx"),
            ("exports: [StatusFilterButtons]", "components/status-filter", "components/StatusFilterButtons.tsx"),
            ("{}", "pages/dashboard", "pages/Dashboard.tsx"),
            ("exports: [TaskProvider, useTasks, TaskStore]", "state/task-store", "state/TaskStore.tsx"),
            ("{}", "app", "App.tsx"),
            ("exports: [card, title]", "styles/task-card", "styles/task-card.module.css"),
            ("exports: [--color-text]", "styles/theme", "styles/theme.css"),
            ("{}", "styles/global", "styles/global.css"),
            ("imports: [components/task-card]", "tests/task-card", "tests/TaskCard.test.tsx"),
            ("imports: [functions/filter-tasks]", "tests/filter-tasks", "tests/filterTasks.test.ts"),
        ];
        for (yaml, id, output) in cases {
            assert_eq!(resolve(yaml, id).output, output, "{id}");
        }
        let m = resolve("{}", "components/task-card");
        assert_eq!(
            (m.kind, m.exports[0].name.as_str(), m.exports[0].kind),
            (ModuleKind::Component, "TaskCard", ExportKind::Component)
        );
        assert_eq!(resolve("exports: [card, --gap]", "styles/x").exports[1].kind, ExportKind::CssCustomProperty);
    }

    #[test]
    fn explicit_fields_win() {
        let m = resolve(
            "id: lib/x\ntype: function\noutput: lib/y.ts\nexports:\n  - {name: y, kind: function, signature: '() => void'}",
            "ignored",
        );
        assert_eq!((m.id.as_str(), m.output.as_str(), m.exports[0].kind), ("lib/x", "lib/y.ts", ExportKind::Function));
        assert!(serde_yaml_ng::from_str::<RawMetadata>("{}").unwrap().resolve("misc/x").is_err());
    }
}
