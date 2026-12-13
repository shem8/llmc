//! Splits a Markdown source file into frontmatter and body.

use super::{Metadata, Specification};
use crate::diagnostics::{Diagnostic, Result};

/// Parse a specification. `path` is only used for reporting.
pub fn parse(path: &str, text: &str) -> Result<Specification> {
    let text = text.strip_prefix('\u{feff}').unwrap_or(text).replace("\r\n", "\n");
    let fail = |m: String| Diagnostic::error("LLMC002", "metadata", m).spec(path);

    let rest = text.strip_prefix("---\n").ok_or_else(|| {
        fail("Specification does not start with YAML frontmatter.".into())
            .help("Begin the file with `---`, the module metadata, and a closing `---`.")
    })?;
    let (yaml, body) = match rest.find("\n---\n") {
        Some(end) => (&rest[..end + 1], &rest[end + 5..]),
        None => match rest.strip_suffix("\n---") {
            Some(yaml) => (yaml, ""),
            None => return Err(fail("Frontmatter is not closed with `---`.".into()).into()),
        },
    };
    let metadata: Metadata = serde_yaml_ng::from_str(yaml).map_err(|e| {
        let d = fail(format!("Invalid metadata: {e}"));
        match e.location() {
            // +1 for the opening fence, which is not part of the YAML text.
            Some(l) => d.at(path, &text, l.line() + 1, l.column()),
            None => d,
        }
    })?;
    let body = body.lines().map(str::trim_end).collect::<Vec<_>>().join("\n").trim().to_string();
    if body.is_empty() {
        return Err(fail("Specification has no body.".into())
            .module(&metadata.id)
            .help("Describe the required behavior in Markdown below the frontmatter.")
            .into());
    }
    Ok(Specification { metadata, path: path.to_string(), body })
}

#[cfg(test)]
mod tests {
    use super::*;

    const OK: &str = "---\nid: models/task\ntype: model\noutput: models/task.ts\nimports: []\nexports:\n  - {name: Task, kind: type}\n---\n\n# Task\n\nBody.  \n";

    #[test]
    fn parses_frontmatter_and_body() {
        let s = parse("spec/a.md", OK).unwrap();
        assert_eq!(s.id().as_str(), "models/task");
        assert_eq!(s.body, "# Task\n\nBody.");
    }

    #[test]
    fn line_endings_and_trailing_space_do_not_change_the_hash() {
        let a = parse("spec/a.md", OK).unwrap();
        let b = parse("spec/a.md", &OK.replace('\n', "\r\n")).unwrap();
        assert_eq!(a.source_hash(), b.source_hash());
    }

    #[test]
    fn rejects_malformed_sources() {
        for bad in ["# no frontmatter", "---\nid: x\n", "---\nid: x\n---\nbody", &OK.replace("type: model", "type: widget")] {
            let d = parse("spec/a.md", bad).unwrap_err().into_diagnostics();
            assert_eq!(d[0].code, "LLMC002", "{bad}");
        }
        assert!(parse("a", "---\nid: a\ntype: model\noutput: a.ts\nimports: []\nexports: []\n---\n").is_err());
    }
}
