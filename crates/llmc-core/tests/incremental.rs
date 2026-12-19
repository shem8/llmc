//! Incremental compilation, caching and publication with the mock backend.

mod common;
use common::*;
use llmc_core::artifact::read_tree;
use llmc_core::build::PlanAction;
use llmc_core::compiler::{Action, CompileOptions};
use llmc_core::diagnostics::CompileError;

#[tokio::test]
async fn unchanged_build_needs_no_inference() {
    let f = Fixture::new();
    let first = f.compile().await;
    assert!(first.success && first.published);
    assert_eq!(f.take_requests(), ["models/task", "functions/progress", "styles/page", "pages/home"]);
    let second = f.compile().await;
    assert_eq!(second.inference_requests, 0);
    assert_eq!(first.tree_hash, second.tree_hash);
    assert_eq!(second.count(Action::Reused), 4);
}

#[tokio::test]
async fn private_function_change_recompiles_one_module() {
    let f = Fixture::new();
    let before = f.compile().await;
    f.take_requests();
    f.write("spec/progress.md", &FUNCTION.replace("Round to the nearest integer", "Round down"));
    let after = f.compile().await;
    assert_eq!(f.take_requests(), ["functions/progress"]);
    for id in ["models/task", "styles/page", "pages/home"] {
        assert_eq!(before.module(id).unwrap().artifact_hash, after.module(id).unwrap().artifact_hash, "{id}");
    }
}

#[tokio::test]
async fn style_change_recompiles_only_the_stylesheet() {
    let f = Fixture::new();
    f.compile().await;
    f.take_requests();
    f.write("spec/style.md", &STYLE.replace("8px", "16px"));
    f.compile().await;
    assert_eq!(f.take_requests(), ["styles/page"]);
}

#[tokio::test]
async fn model_change_invalidates_consumers_transitively_through_types() {
    let f = Fixture::new();
    f.compile().await;
    f.take_requests();
    f.write("spec/task.md", &MODEL.replace("done: boolean", "done: boolean; priority: number"));
    f.compile().await;
    // The page never imports Task, but sees it through `progress(tasks: Task[])`.
    assert_eq!(f.take_requests(), ["models/task", "functions/progress", "pages/home"]);
}

#[tokio::test]
async fn model_rewording_with_the_same_interface_stops_at_the_model() {
    let f = Fixture::new();
    f.compile().await;
    f.take_requests();
    f.write("spec/task.md", &MODEL.replace("# Task\n", "# Task\n\nAn item of work.\n"));
    f.compile().await;
    assert_eq!(f.take_requests(), ["models/task"]);
}

#[tokio::test]
async fn contract_change_reaches_consumers_and_guarantees_are_part_of_it() {
    let f = Fixture::new();
    f.compile().await;
    f.take_requests();
    f.write("spec/progress.md", &FUNCTION.replace("\n---\n\n#", "\nguarantees:\n  - never mutates its input\n---\n\n#"));
    f.compile().await;
    assert_eq!(f.take_requests(), ["functions/progress", "pages/home"]);
}

#[tokio::test]
async fn reverting_a_specification_reuses_the_original_artifact() {
    let f = Fixture::new();
    let a = f.compile().await;
    f.write("spec/style.md", &STYLE.replace("8px", "16px"));
    f.compile().await;
    f.take_requests();
    f.write("spec/style.md", STYLE);
    let c = f.compile().await;
    assert!(f.take_requests().is_empty());
    assert_eq!(a.tree_hash, c.tree_hash);
}

#[tokio::test]
async fn incremental_history_converges_with_a_cache_free_clean_build() {
    let f = Fixture::new();
    f.compile().await;
    f.write("spec/progress.md", &FUNCTION.replace("nearest", "lowest"));
    f.compile().await;
    f.write("spec/task.md", &MODEL.replace("id: string", "id: number"));
    f.write("spec/extra.md", &STYLE.replace("styles/page", "styles/extra"));
    f.compile().await;
    f.remove("spec/extra.md");
    let incremental = f.compile().await;
    let clean = f.compile_with(clean_build()).await;
    assert_eq!(clean.inference_requests, 4);
    assert_eq!(incremental.tree, clean.tree);
    assert_eq!(read_tree(&f.dir.path().join("generated")), clean.tree);
}

#[tokio::test]
async fn deleting_a_module_removes_its_artifact_and_rejects_consumers() {
    let f = Fixture::new();
    f.compile().await;
    f.remove("spec/style.md");
    let CompileError::Diagnostics(d) = f.compiler().compile(&CompileOptions::default()).await.unwrap_err() else { panic!() };
    assert_eq!(d[0].code, "LLMC005");
    assert!(f.exists("generated/styles/page.module.css"), "a failed build keeps the old tree");
    f.write("spec/home.md", &PAGE.replace(", styles/page", ""));
    assert!(f.compile().await.published);
    assert!(!f.exists("generated/styles/page.module.css"));
    assert!(!f.read(".llmc/manifest.json").contains("styles/page"));
}

#[tokio::test]
async fn renaming_an_output_recompiles_the_module_and_its_consumers() {
    let f = Fixture::new();
    f.compile().await;
    f.take_requests();
    f.write("spec/progress.md", &FUNCTION.replace("functions/progress.ts", "functions/ratio.ts"));
    f.compile().await;
    assert_eq!(f.take_requests(), ["functions/progress", "pages/home"]);
    assert!(!f.exists("generated/functions/progress.ts"));
}

#[tokio::test]
async fn model_and_toolchain_changes_invalidate_everything() {
    let mut f = Fixture::new();
    f.compile().await;
    f.take_requests();
    f.model_digest = "sha256:model-b".into();
    f.compile().await;
    assert_eq!(f.take_requests().len(), 4);
    f.toolchain = "toolchain-b".into();
    f.compile().await;
    assert_eq!(f.take_requests().len(), 4);
}

#[tokio::test]
async fn failed_module_skips_consumers_and_keeps_the_previous_tree() {
    let f = Fixture::new();
    let good = f.compile().await;
    f.take_requests();
    f.write("spec/progress.md", &FUNCTION.replace("Round", "BREAK Round"));
    let bad = f.compile().await;
    assert!(!bad.success && !bad.published);
    assert_eq!(bad.module("functions/progress").unwrap().action, Action::Failed);
    assert_eq!(bad.module("pages/home").unwrap().action, Action::Skipped);
    assert_eq!(f.take_requests(), ["functions/progress"], "no repair attempt");
    assert_eq!(read_tree(&f.dir.path().join("generated")), good.tree);
    assert!(f.read(".llmc/logs/rejected/functions__progress.txt").contains("INVALID"));
    assert_eq!(std::fs::read_dir(f.dir.path().join(".llmc/staging")).unwrap().count(), 0);
}

#[tokio::test]
async fn failed_project_validation_is_not_published() {
    let mut f = Fixture::new();
    f.reject_project = true;
    let r = f.compile().await;
    assert!(!r.success && !r.published);
    assert!(!f.exists("generated") && !f.exists(".llmc/manifest.json"));
}

#[tokio::test]
async fn ambiguity_and_truncation_are_reported() {
    let f = Fixture::new();
    f.write("spec/progress.md", &FUNCTION.replace("Round", "AMBIGUOUS"));
    f.write("spec/style.md", &STYLE.replace("8px", "TRUNCATE"));
    let r = f.compile().await;
    let codes: Vec<_> = r.diagnostics.iter().map(|d| (d.code.as_str(), d.module.as_deref().unwrap())).collect();
    assert_eq!(codes, [("LLMC301", "functions/progress"), ("LLMC403", "styles/page")]);
}

#[tokio::test]
async fn damaged_cache_entries_are_discarded() {
    let f = Fixture::new();
    let first = f.compile().await;
    f.take_requests();
    let key = first.module("styles/page").unwrap().input_hash.replace("sha256:", "");
    f.write(&format!(".llmc/cache/{}/{key}/artifact", &key[..2]), "tampered");
    let second = f.compile().await;
    assert_eq!(second.diagnostics[0].code, "LLMC502");
    assert_eq!(f.take_requests(), ["styles/page"]);
    assert_eq!(first.tree_hash, second.tree_hash);
}

#[tokio::test]
async fn edited_generated_files_are_restored() {
    let f = Fixture::new();
    let first = f.compile().await;
    f.write("generated/pages/Home.tsx", "manual edit");
    f.write("generated/extra.ts", "stray");
    f.compile().await;
    assert_eq!(read_tree(&f.dir.path().join("generated")), first.tree);
}

#[tokio::test]
async fn module_build_covers_dependencies_and_consumers_only() {
    let f = Fixture::new();
    f.write("spec/other.md", &STYLE.replace("styles/page", "styles/other"));
    let only = CompileOptions { module: Some("functions/progress".into()), ..Default::default() };
    let r = f.compile_with(only.clone()).await;
    assert!(r.success);
    assert!(!f.take_requests().contains(&"styles/other".to_string()));
    assert!(f.read(".llmc/manifest.json").contains("\"complete\": false"));
    f.compile().await;
    assert!(f.read(".llmc/manifest.json").contains("\"complete\": true"));
    let again = f.compile_with(only).await;
    assert_eq!(again.module("styles/other").unwrap().action, Action::Retained);
    assert!(f.exists("generated/styles/other.module.css"));
}

#[tokio::test]
async fn plan_predicts_without_inference_and_admits_unknown_interfaces() {
    let f = Fixture::new();
    f.compile().await;
    f.take_requests();
    f.write("spec/task.md", &MODEL.replace("done: boolean", "done: string"));
    let plan = f.compiler().plan(None).await.unwrap();
    assert!(f.take_requests().is_empty());
    let get = |id: &str| plan.iter().find(|e| e.module.as_str() == id).unwrap().action;
    assert_eq!(get("models/task"), PlanAction::Recompile);
    assert_eq!(get("functions/progress"), PlanAction::Pending);
    assert_eq!(get("styles/page"), PlanAction::Reuse);
}

#[tokio::test]
async fn manifests_are_byte_identical_for_identical_builds() {
    let (a, b) = (Fixture::new(), Fixture::new());
    a.compile().await;
    b.compile().await;
    assert_eq!(a.read(".llmc/manifest.json"), b.read(".llmc/manifest.json"));
}

#[tokio::test]
async fn every_build_records_the_model_and_its_settings() {
    let f = Fixture::new();
    assert!(f.compile().await.success);
    let record = f.read("generated/llmc-build.toml");
    let config = f.project().config.inference;
    assert!(record.contains(&format!("model = \"{}\"", config.model)), "{record}");
    for setting in ["temperature", "seed", "top_k", "top_p", "num_ctx", "num_predict", "prompt_digest"] {
        assert!(record.contains(&format!("{setting} = ")), "{setting} missing from {record}");
    }
}
