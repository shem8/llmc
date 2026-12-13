use crate::artifact::Artifact;
use crate::diagnostics::{CompileError, Diagnostic, Result};
use crate::hashing::digest_json;
use crate::spec::ModuleId;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

/// Every input that can influence an artifact.
#[derive(Debug, Clone, Serialize)]
pub struct CacheKey<'a> {
    pub compiler_version: &'a str,
    pub language_version: u32,
    pub pipeline_revision: u32,
    pub module_id: &'a ModuleId,
    pub source_hash: &'a str,
    pub import_hashes: Vec<String>,
    pub request_hash: &'a str,
    pub backend_hash: &'a str,
    pub target_hash: &'a str,
}

impl CacheKey<'_> {
    pub fn digest(&self) -> String {
        digest_json(self)
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Provenance {
    pub source_hash: String,
    pub request_hash: String,
    pub backend_hash: String,
    pub target_hash: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CacheEntry {
    pub key: String,
    pub artifact: Artifact,
    pub provenance: Provenance,
}

#[derive(Serialize, Deserialize)]
struct EntryMetadata {
    key: String,
    module_id: ModuleId,
    output: String,
    artifact_hash: String,
    interface_hash: String,
    raw_hash: String,
    companions: std::collections::BTreeMap<String, String>,
    provenance: Provenance,
    /// Entries only ever attest module-level validation. Whether the whole
    /// project passed is recorded in the build manifest.
    validation: String,
}

#[derive(Debug, Clone)]
pub struct Cache {
    dir: PathBuf,
}

impl Cache {
    pub fn new(dir: PathBuf) -> Self {
        Cache { dir }
    }

    fn entry_dir(&self, key: &str) -> PathBuf {
        let hex = key.trim_start_matches("sha256:");
        self.dir.join(&hex[..2]).join(hex)
    }

    /// Look up an entry and verify its integrity. A damaged entry is removed
    /// and reported as a warning, never used.
    pub fn load(&self, key: &str, warnings: &mut Vec<Diagnostic>) -> Option<CacheEntry> {
        let dir = self.entry_dir(key);
        if !dir.is_dir() {
            return None;
        }
        let entry = Self::read(&dir).filter(|e| e.key == key);
        if entry.is_none() {
            let _ = std::fs::remove_dir_all(&dir);
            warnings.push(
                Diagnostic::warning(
                    "LLMC502",
                    "cache",
                    format!("Discarded a damaged cache entry {}.", crate::hashing::short(key)),
                )
                .help("The module is recompiled. No action is required."),
            );
        }
        entry
    }

    fn read(dir: &Path) -> Option<CacheEntry> {
        let meta: EntryMetadata = serde_json::from_str(&std::fs::read_to_string(dir.join("metadata.json")).ok()?).ok()?;
        let artifact = Artifact {
            module_id: meta.module_id,
            output: meta.output,
            content: std::fs::read_to_string(dir.join("artifact")).ok()?,
            companions: meta.companions,
            interface: serde_json::from_str(&std::fs::read_to_string(dir.join("interface.json")).ok()?).ok()?,
            raw_hash: meta.raw_hash,
        };
        (artifact.hash() == meta.artifact_hash && artifact.interface.hash() == meta.interface_hash).then_some(CacheEntry {
            key: meta.key,
            artifact,
            provenance: meta.provenance,
        })
    }

    /// Publish a validated entry. Entries are immutable: when the key already
    /// exists with different content, the existing entry is kept and the
    /// difference is reported as observed nondeterminism.
    pub fn store(&self, entry: &CacheEntry, warnings: &mut Vec<Diagnostic>) -> Result<()> {
        let dir = self.entry_dir(&entry.key);
        if let Some(existing) = self.load(&entry.key, warnings) {
            if existing.artifact.hash() != entry.artifact.hash() {
                warnings.push(
                    Diagnostic::warning(
                        "LLMC503",
                        "cache",
                        "Identical inputs produced a different artifact than an earlier compilation.",
                    )
                    .module(&entry.artifact.module_id)
                    .help("Inference is not reproducible in this environment. Run `llmc verify`."),
                );
            }
            return Ok(());
        }
        let a = &entry.artifact;
        let meta = EntryMetadata {
            key: entry.key.clone(),
            module_id: a.module_id.clone(),
            output: a.output.clone(),
            artifact_hash: a.hash(),
            interface_hash: a.interface.hash(),
            raw_hash: a.raw_hash.clone(),
            companions: a.companions.clone(),
            provenance: entry.provenance.clone(),
            validation: "module".into(),
        };
        let parent = dir.parent().expect("entry has a shard directory");
        let tmp = parent.join(format!(".tmp-{}-{}", std::process::id(), crate::hashing::short(&entry.key)));
        let write = || -> std::io::Result<()> {
            std::fs::create_dir_all(&tmp)?;
            std::fs::write(tmp.join("artifact"), &a.content)?;
            std::fs::write(tmp.join("interface.json"), pretty(&a.interface))?;
            std::fs::write(tmp.join("metadata.json"), pretty(&meta))?;
            std::fs::rename(&tmp, &dir)
        };
        write().map_err(CompileError::io("cannot write cache entry"))
    }

    pub fn clear(&self) -> std::io::Result<()> {
        match std::fs::remove_dir_all(&self.dir) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e),
            _ => Ok(()),
        }
    }
}

fn pretty<T: Serialize>(value: &T) -> String {
    serde_json::to_string_pretty(value).expect("serializable") + "\n"
}
