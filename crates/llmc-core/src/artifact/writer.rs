//! Staging and atomic publication of the generated tree.

use super::Artifact;
use crate::config::is_contained;
use crate::diagnostics::{CompileError, Diagnostic, Result};
use crate::hashing::{digest, digest_json};
use std::collections::BTreeMap;
use std::path::Path;

/// Write one artifact below `root`, refusing any path that could escape it.
pub fn write_staged(root: &Path, artifact: &Artifact) -> Result<()> {
    for (rel, content) in artifact.files() {
        if !is_contained(Path::new(rel)) {
            return Err(Diagnostic::error(
                "LLMC007",
                "artifact writing",
                format!("Output path `{rel}` escapes the generated directory."),
            )
            .module(&artifact.module_id)
            .into());
        }
        let path = root.join(rel);
        std::fs::create_dir_all(path.parent().expect("joined path has a parent"))
            .and_then(|_| std::fs::write(&path, content))
            .map_err(CompileError::io(format!("cannot write {rel}")))?;
    }
    Ok(())
}

/// Replace `target` with the fully validated `staged` directory.
///
/// The old tree is moved aside first and restored if the swap fails, so a
/// failure never leaves a partial tree behind.
pub fn publish(staged: &Path, target: &Path) -> Result<()> {
    if target.is_symlink() {
        return Err(Diagnostic::error(
            "LLMC007",
            "artifact writing",
            format!("{} is a symbolic link; refusing to replace it.", target.display()),
        )
        .into());
    }
    let old = staged.with_extension("old");
    let had_old = target.exists();
    if had_old {
        std::fs::rename(target, &old).map_err(CompileError::io("cannot move the previous generated tree aside"))?;
    }
    if let Err(e) = std::fs::rename(staged, target) {
        if had_old {
            let _ = std::fs::rename(&old, target);
        }
        return Err(CompileError::Io { context: "cannot publish the generated tree".into(), source: e });
    }
    let _ = std::fs::remove_dir_all(&old);
    Ok(())
}

/// Path to content digest for every file below `root`.
pub fn read_tree(root: &Path) -> BTreeMap<String, String> {
    fn walk(root: &Path, dir: &Path, out: &mut BTreeMap<String, String>) {
        for entry in std::fs::read_dir(dir).into_iter().flatten().flatten() {
            let path = entry.path();
            if entry.file_type().is_ok_and(|t| t.is_dir()) {
                walk(root, &path, out);
            } else if let Ok(bytes) = std::fs::read(&path) {
                let rel = path.strip_prefix(root).expect("walked below root");
                out.insert(
                    rel.components().map(|c| c.as_os_str().to_string_lossy()).collect::<Vec<_>>().join("/"),
                    digest(bytes),
                );
            }
        }
    }
    let mut out = BTreeMap::new();
    walk(root, root, &mut out);
    out
}

pub fn tree_hash(tree: &BTreeMap<String, String>) -> String {
    digest_json(tree)
}
