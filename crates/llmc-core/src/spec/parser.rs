//! Splits a Markdown source file into frontmatter and body.

use super::Specification;
use super::metadata::RawMetadata;
use crate::diagnostics::{Diagnostic, Result};

/// Parse a specification. `path` is used for reporting, and below `spec/`
/// it gives the module ID when the frontmatter has none.
pub fn parse(path: &str, text: &str) -> Result<Specification> {
    let id = path.strip_prefix("spec/").unwrap_or(path);
    parse_as(path, id.strip_suffix(".md").unwrap_or(id), text)
}

/// Parse a specification whose default module ID is `default_id`.
pub fn parse_as(path: &str, default_id: &str, text: &str) -> Result<Specification> {
    let text = text.strip_prefix('\u{feff}').unwrap_or(text).replace("\r\n", "\n");
    let fail = |m: String| Diagnostic::error("LLMC002", "metadata", m).spec(path);

    // Without frontmatter everything follows from the file's place.
    let (yaml, body) = match text.strip_prefix("---\n") {
        None => ("", text.as_str()),
        Some(rest) if rest.starts_with("---\n") || rest == "---" => ("", rest.get(4..).unwrap_or("")),
        Some(rest) => match rest.find("\n---\n") {
            Some(end) => (&rest[..end + 1], &rest[end + 5..]),
            None => match rest.strip_suffix("\n---") {
                Some(yaml) => (yaml, ""),
                None => return Err(fail("Frontmatter is not closed with `---`.".into()).into()),
            },
        },
    };
    let yaml = if yaml.trim().is_empty() { "{}" } else { yaml };
    let raw: RawMetadata = serde_yaml_ng::from_str(yaml).map_err(|e| {
        let d = fail(format!("Invalid metadata: {e}"));
        match e.location() {
            // +1 for the opening fence, which is not part of the YAML text.
            Some(l) => d.at(path, &text, l.line() + 1, l.column()),
            None => d,
        }
    })?;
    let mut raw = raw;
    raw.mention(super::mentions::mentions(body));
    raw.declare(super::mentions::declared(body));
    let metadata = raw.resolve(default_id).map_err(fail)?;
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
        for bad in ["---\nid: x\n", "---\nid: x\n---\nbody", &OK.replace("type: model", "type: widget")] {
            let d = parse("spec/a.md", bad).unwrap_err().into_diagnostics();
            assert_eq!(d[0].code, "LLMC002", "{bad}");
        }
        assert!(parse("a", "---\nid: a\ntype: model\noutput: a.ts\nimports: []\nexports: []\n---\n").is_err());
    }

    #[test]
    fn frontmatter_can_be_left_out() {
        let s = parse("spec/functions/filter-tasks.md", "# Filter Tasks\n\nBody.\n").unwrap();
        assert_eq!((s.id().as_str(), s.output()), ("functions/filter-tasks", "functions/filterTasks.ts"));
        let s = parse("spec/models/task.md", "---\nexports: [Task]\n---\n# Task\n").unwrap();
        assert_eq!(s.output(), "models/task.ts");
        assert_eq!(parse("spec/app.md", "---\n---\n# App\n").unwrap().output(), "App.tsx");
    }

    #[test]
    fn mentions_in_the_body_are_imports() {
        let text = "---\nimports: [models/task]\n---\n# Card test\n\nTest @components/task-card with a @models/task.\n";
        let s = parse("spec/tests/task-card.md", text).unwrap();
        let ids: Vec<_> = s.metadata.imports.iter().map(|i| i.as_str()).collect();
        assert_eq!(ids, ["models/task", "components/task-card"]);
        assert_eq!(s.output(), "tests/TaskCard.test.tsx");
    }
}
