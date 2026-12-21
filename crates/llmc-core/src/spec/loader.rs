//! Discovers specification files in a stable order.

use super::{ModuleId, ModuleKind, Specification, parse_as};
use crate::diagnostics::{CompileError, Diagnostic, Result};
use std::collections::BTreeSet;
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
    own_stylesheets(&mut specs);
    if specs.is_empty() {
        return Err(
            Diagnostic::error("LLMC002", "source loading", format!("No specifications found in {}.", dir.display())).into()
        );
    }
    Ok(specs)
}

/// A component or page uses the stylesheet with its own name, such as
/// `styles/task-card` for `components/task-card`, without mentioning it.
fn own_stylesheets(specs: &mut [Specification]) {
    let styles: BTreeSet<String> =
        specs.iter().filter(|s| s.kind() == ModuleKind::Style).map(|s| s.id().as_str().to_string()).collect();
    for spec in specs.iter_mut().filter(|s| matches!(s.kind(), ModuleKind::Component | ModuleKind::Page)) {
        let name = spec.id().as_str().rsplit('/').next().unwrap_or_default();
        let own = format!("styles/{name}");
        if styles.contains(&own) && !spec.metadata.imports.iter().any(|i| i.as_str() == own) {
            spec.metadata.imports.push(ModuleId(own));
        }
    }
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn components_and_pages_use_the_stylesheet_with_their_name() {
        let dir = std::env::temp_dir().join(format!("llmc-own-styles-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        for (path, text) in [
            ("styles/card.md", "# Card\n\n- card: a white box.\n"),
            ("styles/other.md", "# Other\n\n- other: a red box.\n"),
            ("components/card.md", "# Card\n\nA card.\n"),
            ("components/plain.md", "# Plain\n\nUses @styles/other.\n"),
        ] {
            std::fs::create_dir_all(dir.join(path).parent().unwrap()).unwrap();
            std::fs::write(dir.join(path), text).unwrap();
        }
        let specs = load_dir(&dir, &dir).unwrap();
        let imports = |id: &str| -> Vec<String> {
            let s = specs.iter().find(|s| s.id().as_str() == id).unwrap();
            s.metadata.imports.iter().map(|i| i.as_str().to_string()).collect()
        };
        assert_eq!(imports("components/card"), ["styles/card"]);
        assert_eq!(imports("components/plain"), ["styles/other"]);
        let _ = std::fs::remove_dir_all(&dir);
    }
}
