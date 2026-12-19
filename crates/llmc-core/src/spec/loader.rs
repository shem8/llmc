//! Discovers specification files in a stable order.

use super::{Specification, parse_as};
use crate::diagnostics::{CompileError, Diagnostic, Result};
use std::path::{Path, PathBuf};

/// Load every `.md` file below `dir`, sorted by path. Reports all parse
/// errors at once. Symlinks are rejected so sources cannot escape the tree.
pub fn load_dir(root: &Path, dir: &Path) -> Result<Vec<Specification>> {
    let mut files = Vec::new();
    walk(dir, &mut files)?;
    files.sort();
    let (mut specs, mut errors) = (Vec::new(), Vec::new());
    for file in files {
        let rel = file.strip_prefix(root).unwrap_or(&file);
        let name = rel.components().map(|c| c.as_os_str().to_string_lossy()).collect::<Vec<_>>().join("/");
        let text = std::fs::read_to_string(&file).map_err(CompileError::io(format!("cannot read {name}")))?;
        let below = file.strip_prefix(dir).unwrap_or(&file).with_extension("");
        let id = below.components().map(|c| c.as_os_str().to_string_lossy()).collect::<Vec<_>>().join("/");
        match parse_as(&name, &id, &text) {
            Ok(s) => specs.push(s),
            Err(e) => errors.extend(e.into_diagnostics()),
        }
    }
    if !errors.is_empty() {
        return Err(errors.into());
    }
    if specs.is_empty() {
        return Err(
            Diagnostic::error("LLMC002", "source loading", format!("No specifications found in {}.", dir.display())).into()
        );
    }
    Ok(specs)
}

fn walk(dir: &Path, out: &mut Vec<PathBuf>) -> Result<()> {
    let context = || format!("cannot read specification directory {}", dir.display());
    for entry in std::fs::read_dir(dir).map_err(CompileError::io(context()))? {
        let entry = entry.map_err(CompileError::io(context()))?;
        let kind = entry.file_type().map_err(CompileError::io(context()))?;
        let path = entry.path();
        if kind.is_symlink() {
            return Err(Diagnostic::error(
                "LLMC007",
                "source loading",
                format!("Symbolic links are not permitted in the specification tree: {}", path.display()),
            )
            .into());
        } else if kind.is_dir() {
            walk(&path, out)?;
        } else if path.extension().is_some_and(|e| e == "md") {
            out.push(path);
        }
    }
    Ok(())
}
