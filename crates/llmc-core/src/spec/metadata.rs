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

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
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
