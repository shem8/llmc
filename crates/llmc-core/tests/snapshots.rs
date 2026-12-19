//! Snapshots of everything the compiler shows or sends.

mod common;
use common::*;
use llmc_core::config::{Config, Project};
use llmc_core::diagnostics::{Diagnostic, render};
use llmc_core::target::{CompilationTarget, TypeScriptReactTarget};

#[tokio::test]
async fn prompt_contains_contracts_but_no_implementation_or_paths() {
    let f = Fixture::new();
    f.compile().await;
    let i = f.compiler().inspect(&"pages/home".into()).await.unwrap();
    insta::assert_snapshot!("page_prompt", i.rendered_prompt);
    assert!(!i.rendered_prompt.contains(&*f.dir.path().to_string_lossy()));
    assert!(!i.rendered_prompt.contains("Round to the nearest integer"), "dependency bodies must stay private");
    let again = f.compiler().inspect(&"pages/home".into()).await.unwrap();
    assert_eq!(i.request_hash, again.request_hash);
}

#[tokio::test]
async fn graph_and_plan() {
    let f = Fixture::new();
    let g = f.compiler().check().unwrap();
    insta::assert_snapshot!("graph_dot", g.to_dot());
    insta::assert_json_snapshot!("graph_json", g.to_json());
    f.compile().await;
    f.write("spec/style.md", &STYLE.replace("8px", "16px"));
    insta::assert_json_snapshot!("plan", f.compiler().plan(None).await.unwrap());
}

#[tokio::test]
async fn manifest() {
    let f = Fixture::new();
    f.compile().await;
    insta::assert_snapshot!("manifest_shape", regex_free_mask(&f.read(".llmc/manifest.json")));
}

/// Hashes change with every prompt edit; the shape must not.
fn regex_free_mask(text: &str) -> String {
    text.lines()
        .map(|l| match l.find("sha256:") {
            Some(i) => format!("{}<hash>{}", &l[..i], l[i..].trim_start_matches(|c: char| c != '"')),
            None => l.to_string(),
        })
        .collect::<Vec<_>>()
        .join("\n")
}

#[test]
fn diagnostics() {
    let d = Diagnostic::error(
        "LLMC104",
        "artifact validation",
        "Generated implementation imports \"lucide-react\", but the dependency is not permitted.",
    )
    .spec("spec/components/task-card.md")
    .module("components/task-card")
    .artifact("components/TaskCard.tsx:2")
    .help("Add it to [dependencies].allowed or change the specification.");
    insta::assert_snapshot!("diagnostic", render(&d, false));
    let bad = "---\nid: a\ntype: widget\noutput: a.ts\nimports: []\nexports: []\n---\nbody\n";
    let e = llmc_core::spec::parse("spec/a.md", bad).unwrap_err().into_diagnostics();
    insta::assert_snapshot!("metadata_diagnostic", render(&e[0], false));
}

#[test]
fn metadata_rules() {
    let config = Config::parse("c", "[project]\nname='x'\n[dependencies]\nallowed=['react']\n").unwrap();
    let target = TypeScriptReactTarget::new(&Project { root: ".".into(), config });
    let code = |text: &str| {
        let s = llmc_core::spec::parse("spec/a.md", text).unwrap();
        target.validate_spec(&s, &[]).first().map(|d| d.code.clone())
    };
    assert_eq!(code(FUNCTION), None);
    assert_eq!(code(&FUNCTION.replace("output: functions/progress.ts", "output: ../progress.ts")).as_deref(), Some("LLMC007"));
    assert_eq!(code(&FUNCTION.replace("output: functions/progress.ts", "output: /etc/progress.ts")).as_deref(), Some("LLMC007"));
    assert_eq!(code(&FUNCTION.replace("progress.ts", "progress.py")).as_deref(), Some("LLMC008"));
    assert_eq!(code(&FUNCTION.replace("    signature: \"(tasks: Task[]) => number\"\n", "")), None);
    assert_eq!(code(&FUNCTION.replace("(tasks: Task[]) => number", "number")).as_deref(), Some("LLMC009"));
    let bare = llmc_core::spec::parse("spec/functions/count.md", "# Count\n\nCount the tasks.\n").unwrap();
    assert!(target.validate_spec(&bare, &[]).is_empty());
    assert_eq!(code(&MODEL.replace("kind: type", "kind: css-class")).as_deref(), Some("LLMC009"));
    assert_eq!(code(&FUNCTION.replace("\nexports:", "\nexternals: [left-pad]\nexports:")).as_deref(), Some("LLMC104"));
}
