//! Specification source files.

mod loader;
mod mentions;
mod metadata;
mod parser;

pub use loader::{as_command_line, load_dir};
pub use metadata::{ExportContract, ExportKind, Metadata, ModuleId, ModuleKind};
pub use metadata::{camel, kind_of, pascal};
pub use parser::{parse, parse_as};

use serde::Serialize;

/// One independently compilable specification.
#[derive(Debug, Clone, Serialize)]
pub struct Specification {
    pub metadata: Metadata,
    /// Path relative to the project root, with forward slashes.
    pub path: String,
    /// Markdown body with normalized line endings.
    pub body: String,
}

impl Specification {
    pub fn id(&self) -> &ModuleId {
        &self.metadata.id
    }
    pub fn kind(&self) -> ModuleKind {
        self.metadata.kind
    }
    pub fn output(&self) -> &str {
        &self.metadata.output
    }
    /// Hash of the maintained source, ignoring insignificant whitespace.
    pub fn source_hash(&self) -> String {
        crate::hashing::digest_json(&(&self.metadata, &self.body))
    }
}
