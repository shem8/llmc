//! A project in a temporary directory, compiled with the mock backend and a
//! target that needs neither Node.js nor a model.
#![allow(dead_code)]

use llmc_core::artifact::{DeclarationKind, PublicDeclaration, PublicInterface};
use llmc_core::build::{CompilationContext, ImportedContract};
use llmc_core::compiler::{CompileOptions, CompileReport, Compiler};
use llmc_core::config::{Config, Project};
use llmc_core::diagnostics::{Diagnostic, Result};
use llmc_core::inference::*;
use llmc_core::prompt::Prompt;
use llmc_core::spec::{ExportKind, Specification};
use llmc_core::target::{CompilationTarget, Finalized, TypeScriptReactTarget, declared_interface};
use std::collections::BTreeMap;
use std::path::Path;
use std::sync::{Arc, Mutex};

pub struct Fixture {
    pub dir: tempfile::TempDir,
    pub requests: Arc<Mutex<Vec<String>>>,
    pub model_digest: String,
    pub toolchain: String,
    /// Breaks whole-project validation when set.
    pub reject_project: bool,
}

struct Shared {
    inner: MockBackend,
    log: Arc<Mutex<Vec<String>>>,
}

#[async_trait::async_trait]
impl InferenceBackend for Shared {
    async fn generate(&self, r: &InferenceRequest) -> std::result::Result<InferenceResponse, InferenceError> {
        let id = r.prompt.user.lines().find_map(|l| l.strip_prefix("id: ")).unwrap().to_string();
        self.log.lock().unwrap().push(id);
        self.inner.generate(r).await
    }
    async fn fingerprint(&self) -> std::result::Result<BackendFingerprint, InferenceError> {
        self.inner.fingerprint().await
    }
}

/// Real metadata rules and prompts; trivial artifact validation. A type's
/// "shape" is whatever the specification says after `shape:`.
struct FakeTarget {
    real: TypeScriptReactTarget,
    toolchain: String,
    reject_project: bool,
}

impl CompilationTarget for FakeTarget {
    fn fingerprint(&self) -> Result<String> {
        Ok(self.toolchain.clone())
    }
    fn validate_spec(&self, s: &Specification, i: &[&Specification]) -> Vec<Diagnostic> {
        self.real.validate_spec(s, i)
    }
    fn import_contract(&self, c: &Specification, d: &Specification, i: PublicInterface) -> ImportedContract {
        self.real.import_contract(c, d, i)
    }
    fn externals(&self, s: &Specification) -> Vec<String> {
        self.real.externals(s)
    }
    fn build_prompt(&self, c: &CompilationContext) -> Prompt {
        self.real.build_prompt(c)
    }
    fn finalize(&self, code: &str, ctx: &CompilationContext, _: &Path) -> Result<Finalized> {
        if code.contains("INVALID") {
            return Err(Diagnostic::error("LLMC204", "artifact validation", "invalid code").into());
        }
        let m = &ctx.specification.metadata;
        let mut interface = declared_interface(m);
        let shape = ctx.specification.body.lines().find_map(|l| l.strip_prefix("shape: ")).unwrap_or("unknown");
        for e in m.exports.iter().filter(|e| e.kind == ExportKind::Type && e.definition.is_none()) {
            interface.declarations.push(PublicDeclaration {
                name: e.name.clone(),
                kind: DeclarationKind::Type,
                text: format!("export interface {} {shape}", e.name),
            });
        }
        Ok(Finalized { content: code.to_string() + "\n", companions: BTreeMap::new(), interface })
    }
    fn validate_project(&self, _: &Path, _: &[&Specification]) -> Result<()> {
        if self.reject_project {
            return Err(Diagnostic::error("LLMC204", "project type checking", "project rejected").into());
        }
        Ok(())
    }
}

pub const MODEL: &str = "---\nid: models/task\ntype: model\noutput: models/task.ts\nimports: []\nexports:\n  - {name: Task, kind: type}\n---\n\n# Task\n\nshape: { id: string; done: boolean }\n";
pub const FUNCTION: &str = "---\nid: functions/progress\ntype: function\noutput: functions/progress.ts\nimports: [models/task]\nexports:\n  - name: progress\n    kind: function\n    signature: \"(tasks: Task[]) => number\"\n---\n\n# Progress\n\nRound to the nearest integer.\n";
pub const STYLE: &str = "---\nid: styles/page\ntype: style\noutput: styles/page.module.css\nimports: []\nexports:\n  - {name: page, kind: css-class}\n---\n\n# Page\n\n8px radius.\n";
pub const PAGE: &str = "---\nid: pages/home\ntype: page\noutput: pages/Home.tsx\nimports: [functions/progress, styles/page]\nexports:\n  - {name: Home, kind: component, props: {}}\n---\n\n# Home\n\nShow progress.\n";

impl Fixture {
    pub fn new() -> Self {
        let f = Fixture {
            dir: tempfile::tempdir().unwrap(),
            requests: Arc::default(),
            model_digest: "sha256:model-a".into(),
            toolchain: "toolchain-a".into(),
            reject_project: false,
        };
        f.write("spec/task.md", MODEL);
        f.write("spec/progress.md", FUNCTION);
        f.write("spec/style.md", STYLE);
        f.write("spec/home.md", PAGE);
        f
    }
    pub fn write(&self, path: &str, text: &str) {
        let p = self.dir.path().join(path);
        std::fs::create_dir_all(p.parent().unwrap()).unwrap();
        std::fs::write(p, text).unwrap();
    }
    pub fn remove(&self, path: &str) {
        let p = self.dir.path().join(path);
        if p.is_dir() { std::fs::remove_dir_all(p).unwrap() } else { std::fs::remove_file(p).unwrap() }
    }
    pub fn read(&self, path: &str) -> String {
        std::fs::read_to_string(self.dir.path().join(path)).unwrap()
    }
    pub fn exists(&self, path: &str) -> bool {
        self.dir.path().join(path).exists()
    }
    pub fn project(&self) -> Project {
        let config =
            Config::parse("compiler.toml", "[project]\nname = \"fixture\"\n[dependencies]\nallowed = [\"react\"]\n").unwrap();
        Project { root: self.dir.path().canonicalize().unwrap(), config }
    }
    /// The mock "model" echoes the module ID and a hash of the specification.
    pub fn compiler(&self) -> Compiler {
        let mut inner = MockBackend::new(|r| {
            let id = r.prompt.user.lines().find_map(|l| l.strip_prefix("id: ")).unwrap();
            let body = r.prompt.user.split("# Specification").nth(1).unwrap();
            if body.contains("AMBIGUOUS") {
                let content = r#"{"status":"error","diagnostics":[{"code":"AMBIGUOUS_SPEC","message":"order is undefined"}]}"#;
                return Ok(InferenceResponse { content: content.into(), ..Default::default() });
            }
            if body.contains("TRUNCATE") {
                return Err(InferenceError::Truncated(4096));
            }
            let marker = if body.contains("BREAK") { "INVALID" } else { "ok" };
            MockBackend::success(&format!("// {id} {marker} {}", llmc_core::hashing::digest(&r.prompt.user)))
        });
        inner.model_digest = self.model_digest.clone();
        let project = self.project();
        let target = FakeTarget {
            real: TypeScriptReactTarget::new(&project),
            toolchain: self.toolchain.clone(),
            reject_project: self.reject_project,
        };
        Compiler::new(project, Box::new(target), Box::new(Shared { inner, log: self.requests.clone() }))
    }
    pub async fn compile_with(&self, options: CompileOptions) -> CompileReport {
        self.compiler().compile(&options).await.unwrap()
    }
    pub async fn compile(&self) -> CompileReport {
        self.compile_with(CompileOptions::default()).await
    }
    /// Module IDs requested from the model since the last call.
    pub fn take_requests(&self) -> Vec<String> {
        std::mem::take(&mut *self.requests.lock().unwrap())
    }
}

pub fn clean_build() -> CompileOptions {
    CompileOptions { clean: true, read_cache: false, write_cache: false, publish: false, module: None }
}
