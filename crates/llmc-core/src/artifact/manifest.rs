use crate::diagnostics::{CompileError, Result};
use crate::spec::ModuleId;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

/// Canonical record of a successful compilation. Contains no timestamps or
/// measurements, so identical builds produce identical manifests.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Manifest {
    pub compiler_version: String,
    /// Hash of the complete generated source tree.
    pub project_hash: String,
    /// False when a `--module` build left other modules stale or missing.
    pub complete: bool,
    pub toolchain_hash: String,
    pub backend_hash: String,
    pub modules: BTreeMap<ModuleId, ManifestModule>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManifestModule {
    pub source_hash: String,
    pub input_hash: String,
    pub artifact_hash: String,
    pub interface_hash: String,
    pub output: String,
}

impl Manifest {
    pub fn path(state_dir: &Path) -> PathBuf {
        state_dir.join("manifest.json")
    }
    /// The previous successful build, if there is a readable one.
    pub fn load(state_dir: &Path) -> Option<Manifest> {
        serde_json::from_str(&std::fs::read_to_string(Self::path(state_dir)).ok()?).ok()
    }
    pub fn save(&self, state_dir: &Path) -> Result<()> {
        let text = serde_json::to_string_pretty(self).expect("serializable") + "\n";
        let path = Self::path(state_dir);
        let tmp = path.with_extension("json.tmp");
        std::fs::write(&tmp, text)
            .and_then(|_| std::fs::rename(&tmp, &path))
            .map_err(CompileError::io("cannot write build manifest"))
    }
}
