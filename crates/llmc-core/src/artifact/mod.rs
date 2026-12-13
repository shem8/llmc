//! Generated artifacts and their public interfaces.

mod manifest;
mod writer;

pub use manifest::{Manifest, ManifestModule};
pub use writer::{publish, read_tree, tree_hash, write_staged};

use crate::hashing::digest_json;
use crate::spec::ModuleId;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum DeclarationKind {
    Type,
    Value,
    CssClass,
    CssCustomProperty,
}

impl DeclarationKind {
    pub fn is_typescript(self) -> bool {
        matches!(self, DeclarationKind::Type | DeclarationKind::Value)
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PublicDeclaration {
    pub name: String,
    pub kind: DeclarationKind,
    pub text: String,
}

/// Everything a consumer may know about a module.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PublicInterface {
    pub module_id: ModuleId,
    pub declarations: Vec<PublicDeclaration>,
    pub behavioral_contracts: Vec<String>,
}

impl PublicInterface {
    pub fn hash(&self) -> String {
        digest_json(self)
    }
}

/// A validated, canonicalized compilation result.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Artifact {
    pub module_id: ModuleId,
    pub output: String,
    pub content: String,
    /// Compiler-owned files derived from the artifact, such as CSS Module
    /// type declarations, by output path.
    pub companions: BTreeMap<String, String>,
    pub interface: PublicInterface,
    /// Hash of the raw model response this artifact came from.
    pub raw_hash: String,
}

impl Artifact {
    pub fn hash(&self) -> String {
        digest_json(&(&self.output, &self.content, &self.companions))
    }
    /// All files this artifact contributes to the generated tree.
    pub fn files(&self) -> impl Iterator<Item = (&str, &str)> {
        std::iter::once((self.output.as_str(), self.content.as_str()))
            .chain(self.companions.iter().map(|(p, c)| (p.as_str(), c.as_str())))
    }
}
