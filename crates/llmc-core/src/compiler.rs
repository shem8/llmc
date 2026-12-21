//! The compiler driver. Owns all orchestration.

use crate::artifact::{Artifact, Manifest, ManifestModule, publish, read_tree, tree_hash, write_staged};
use crate::build::{CompilationContext, Interfaces, PlanAction, PlanEntry, context_for, select};
use crate::cache::{Cache, CacheEntry, CacheKey, Provenance};
use crate::config::Project;
use crate::diagnostics::{CompileError, Diagnostic, Result, Severity};
use crate::graph::DependencyGraph;
use crate::hashing::digest;
use crate::inference::{
    BackendFingerprint, CompilationResponse, GenerationOptions, InferenceBackend, InferenceError, InferenceRequest,
    InferenceResponse, parse_response,
};
use crate::lockfile::{Difference, Lockfile};
use crate::spec::{self, ModuleId, Specification};
use crate::target::{CompilationTarget, declared_interface, is_fully_declared};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet};
use std::path::PathBuf;
use std::time::Instant;

#[derive(Debug, Clone)]
pub struct CompileOptions {
    /// Limit evaluation to this module, its consumers and their dependencies.
    pub module: Option<ModuleId>,
    /// Ignore the previous generated tree.
    pub clean: bool,
    /// Reuse artifacts from the cache.
    pub read_cache: bool,
    /// Store validated artifacts in the cache.
    pub write_cache: bool,
    /// Replace the generated tree and manifest on success.
    pub publish: bool,
}

impl Default for CompileOptions {
    fn default() -> Self {
        CompileOptions { module: None, clean: false, read_cache: true, write_cache: true, publish: true }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Action {
    Compiled,
    Reused,
    Failed,
    /// Not attempted because a dependency failed.
    Skipped,
    /// Outside the selected module set; kept from the previous build.
    Retained,
}

#[derive(Debug, Clone, Serialize)]
pub struct ModuleReport {
    pub module: ModuleId,
    pub action: Action,
    pub input_hash: String,
    pub artifact_hash: String,
    pub interface_hash: String,
    pub raw_hash: String,
    pub prompt_tokens: u64,
    pub output_tokens: u64,
    pub inference_ms: u64,
    pub validation_ms: u64,
    pub retries: u32,
}

impl ModuleReport {
    fn new(module: &ModuleId, action: Action) -> Self {
        ModuleReport {
            module: module.clone(),
            action,
            input_hash: String::new(),
            artifact_hash: String::new(),
            interface_hash: String::new(),
            raw_hash: String::new(),
            prompt_tokens: 0,
            output_tokens: 0,
            inference_ms: 0,
            validation_ms: 0,
            retries: 0,
        }
    }
}

/// Measurements and results of one compilation. Unlike the manifest, this
/// includes timings and is never compared between builds.
#[derive(Debug, Clone, Serialize)]
pub struct CompileReport {
    pub success: bool,
    pub published: bool,
    pub modules: Vec<ModuleReport>,
    pub diagnostics: Vec<Diagnostic>,
    /// Generated file path to content hash.
    pub tree: BTreeMap<String, String>,
    pub tree_hash: String,
    pub inference_requests: u64,
    pub project_validation_ms: u64,
    pub total_ms: u64,
}

impl CompileReport {
    pub fn count(&self, action: Action) -> usize {
        self.modules.iter().filter(|m| m.action == action).count()
    }
    pub fn module(&self, id: &str) -> Option<&ModuleReport> {
        self.modules.iter().find(|m| m.module.as_str() == id)
    }
    /// The successful report, or all diagnostics.
    pub fn into_result(self) -> Result<CompileReport> {
        if self.success { Ok(self) } else { Err(self.diagnostics.into()) }
    }
}

#[derive(Debug, Clone)]
pub enum Event<'a> {
    Inferring { module: &'a ModuleId, position: usize, total: usize },
    Finished(&'a ModuleReport),
    ValidatingProject,
}

type Observer = Box<dyn Fn(&Event<'_>) + Send + Sync>;

/// Everything `llmc inspect` shows about a module.
#[derive(Debug, Clone, Serialize)]
pub struct Inspection {
    pub module: ModuleId,
    pub input_hash: String,
    pub request: InferenceRequest,
    pub request_hash: String,
    pub rendered_prompt: String,
    pub cached_artifact_hash: Option<String>,
    pub cached_interface_hash: Option<String>,
}

struct Environment {
    backend_hash: String,
    fingerprint: BackendFingerprint,
    target_hash: String,
    /// Set when the backend could not be reached and the lockfile was used.
    offline: Option<InferenceError>,
}

pub struct Compiler {
    project: Project,
    target: Box<dyn CompilationTarget>,
    backend: Box<dyn InferenceBackend>,
    cache: Cache,
    observer: Option<Observer>,
}

impl Compiler {
    pub fn new(project: Project, target: Box<dyn CompilationTarget>, backend: Box<dyn InferenceBackend>) -> Self {
        Compiler { cache: Cache::new(project.cache_dir()), project, target, backend, observer: None }
    }
    pub fn observe(mut self, f: impl Fn(&Event<'_>) + Send + Sync + 'static) -> Self {
        self.observer = Some(Box::new(f));
        self
    }
    pub fn project(&self) -> &Project {
        &self.project
    }
    pub fn backend(&self) -> &dyn InferenceBackend {
        &*self.backend
    }
    pub fn cache(&self) -> &Cache {
        &self.cache
    }
    fn emit(&self, e: Event<'_>) {
        if let Some(f) = &self.observer {
            f(&e);
        }
    }

    /// Load and validate all sources without any inference.
    pub fn check(&self) -> Result<DependencyGraph> {
        let mut specs = spec::load_dir(&self.project.root, &self.project.spec_dir())?;
        if self.project.config.target.is_node() {
            spec::as_command_line(&mut specs);
        }
        let graph = DependencyGraph::build(specs)?;
        let errors: Vec<_> = graph
            .specs()
            .flat_map(|s| {
                let deps: Vec<_> = s.metadata.imports.iter().filter_map(|d| graph.get(d)).collect();
                self.target.validate_spec(s, &deps)
            })
            .collect();
        if errors.is_empty() { Ok(graph) } else { Err(errors.into()) }
    }

    async fn environment(&self) -> Result<Environment> {
        let target_hash = self.target.fingerprint()?;
        let (fingerprint, offline) = match self.backend.fingerprint().await {
            Ok(f) => (f, None),
            // Cached modules need no model, so fall back to the locked identity.
            Err(e @ InferenceError::Unavailable { .. }) => match Lockfile::load(&self.project.root)? {
                Some(lock) => (lock.model, Some(e)),
                None => return Err(e.to_diagnostic().into()),
            },
            Err(e) => return Err(e.to_diagnostic().into()),
        };
        Ok(Environment { backend_hash: fingerprint.hash(), fingerprint, target_hash, offline })
    }

    fn request(&self, ctx: &CompilationContext) -> InferenceRequest {
        InferenceRequest::new(self.target.build_prompt(ctx), &self.project.config.inference)
    }

    fn input_hash(&self, ctx: &CompilationContext, request_hash: &str, env: &Environment) -> (String, Provenance) {
        let source_hash = ctx.specification.source_hash();
        let key = CacheKey {
            compiler_version: crate::COMPILER_VERSION,
            language_version: crate::LANGUAGE_VERSION,
            pipeline_revision: crate::PIPELINE_REVISION,
            module_id: ctx.specification.id(),
            source_hash: &source_hash,
            import_hashes: ctx.imports.iter().map(|i| i.interface.hash()).collect(),
            request_hash,
            backend_hash: &env.backend_hash,
            target_hash: &env.target_hash,
        }
        .digest();
        let provenance = Provenance {
            source_hash,
            request_hash: request_hash.into(),
            backend_hash: env.backend_hash.clone(),
            target_hash: env.target_hash.clone(),
        };
        (key, provenance)
    }

    /// Predict a compilation without running inference.
    pub async fn plan(&self, only: Option<&ModuleId>) -> Result<Vec<PlanEntry>> {
        let graph = self.check()?;
        self.known(&graph, only)?;
        let env = self.environment().await?;
        let mut interfaces = Interfaces::new();
        let mut plan = Vec::new();
        for id in select(&graph, only) {
            let spec = graph.get(&id).expect("selected from the graph");
            let Some(ctx) = context_for(spec, &graph, &interfaces, &*self.target) else {
                let unknown: Vec<_> =
                    spec.metadata.imports.iter().filter(|d| !interfaces.contains_key(*d)).map(ModuleId::to_string).collect();
                if is_fully_declared(&spec.metadata) {
                    interfaces.insert(id.clone(), declared_interface(&spec.metadata));
                }
                plan.push(PlanEntry {
                    module: id,
                    action: PlanAction::Pending,
                    reason: format!("the interface of {} must be evaluated after it is compiled", unknown.join(", ")),
                });
                continue;
            };
            let (key, _) = self.input_hash(&ctx, &self.request(&ctx).hash(), &env);
            let entry = self.cache.load(&key, &mut Vec::new());
            let (action, reason) = match entry {
                Some(e) => {
                    interfaces.insert(id.clone(), e.artifact.interface);
                    (PlanAction::Reuse, "inputs unchanged since a validated compilation".to_string())
                }
                None => {
                    if is_fully_declared(&spec.metadata) {
                        interfaces.insert(id.clone(), declared_interface(&spec.metadata));
                    }
                    (PlanAction::Recompile, self.why(spec))
                }
            };
            plan.push(PlanEntry { module: id, action, reason });
        }
        Ok(plan)
    }

    fn why(&self, spec: &Specification) -> String {
        match Manifest::load(&self.project.state_dir()).and_then(|m| m.modules.get(spec.id()).cloned()) {
            None => "not compiled before".into(),
            Some(m) if m.source_hash != spec.source_hash() => "specification changed".into(),
            Some(_) => "an imported contract, prompt, model or toolchain changed".into(),
        }
    }

    fn known(&self, graph: &DependencyGraph, id: Option<&ModuleId>) -> Result<()> {
        match id {
            Some(id) if graph.get(id).is_none() => {
                Err(Diagnostic::error("LLMC005", "module selection", format!("No module with ID `{id}`.")).into())
            }
            _ => Ok(()),
        }
    }

    /// The contexts and requests of all modules in a compiled project, for
    /// benchmarks that issue requests outside a normal compilation. Modules
    /// whose dependencies have no validated artifact are left out.
    pub async fn contexts(&self) -> Result<Vec<(CompilationContext, InferenceRequest, Option<Artifact>)>> {
        let graph = self.check()?;
        let env = self.environment().await?;
        let mut interfaces = Interfaces::new();
        let mut out = Vec::new();
        for id in graph.order() {
            let Some(ctx) = context_for(graph.get(id).expect("in graph"), &graph, &interfaces, &*self.target) else { continue };
            let request = self.request(&ctx);
            let (key, _) = self.input_hash(&ctx, &request.hash(), &env);
            let artifact = self.cache.load(&key, &mut Vec::new()).map(|e| e.artifact);
            if let Some(a) = &artifact {
                interfaces.insert(id.clone(), a.interface.clone());
            }
            out.push((ctx, request, artifact));
        }
        Ok(out)
    }

    /// Show exactly what would be sent to the model for one module.
    pub async fn inspect(&self, id: &ModuleId) -> Result<Inspection> {
        let graph = self.check()?;
        self.known(&graph, Some(id))?;
        let env = self.environment().await?;
        let mut interfaces = Interfaces::new();
        for dep in graph.order().iter().filter(|d| graph.dependencies_of(id).contains(*d)) {
            let spec = graph.get(dep).expect("in graph");
            let ctx = context_for(spec, &graph, &interfaces, &*self.target);
            let known = ctx.as_ref().map(|ctx| {
                let request = self.request(ctx);
                let hash = request.hash();
                let (key, _) = self.input_hash(ctx, &hash, &env);
                let cached = self.cache.load(&key, &mut Vec::new());
                (request, hash, key, cached)
            });
            if dep == id {
                let Some((request, request_hash, input_hash, cached)) = known else { break };
                return Ok(Inspection {
                    module: id.clone(),
                    input_hash,
                    rendered_prompt: request.prompt.render_chatml(),
                    request,
                    request_hash,
                    cached_artifact_hash: cached.as_ref().map(|c| c.artifact.hash()),
                    cached_interface_hash: cached.as_ref().map(|c| c.artifact.interface.hash()),
                });
            }
            if let Some((.., Some(entry))) = known {
                interfaces.insert(dep.clone(), entry.artifact.interface);
            } else if is_fully_declared(&spec.metadata) {
                interfaces.insert(dep.clone(), declared_interface(&spec.metadata));
            }
        }
        Err(Diagnostic::error(
            "LLMC506",
            "inspection",
            format!("The exact context of `{id}` depends on interfaces that have not been compiled yet."),
        )
        .help("Run `llmc compile` first.")
        .into())
    }

    /// Compile the project. Setup problems are returned as errors; problems
    /// with individual modules are collected in the report.
    pub async fn compile(&self, options: &CompileOptions) -> Result<CompileReport> {
        let started = Instant::now();
        let graph = self.check()?;
        self.known(&graph, options.module.as_ref())?;
        let env = self.environment().await?;
        let read_cache = options.read_cache && self.project.config.compiler.incremental;
        let previous = if options.clean { None } else { Manifest::load(&self.project.state_dir()) };

        let staging = Staging::create(&self.project)?;
        let order = select(&graph, options.module.as_ref());
        let mut interfaces = Interfaces::new();
        let mut manifest_modules = BTreeMap::new();
        let mut failed: BTreeSet<ModuleId> = BTreeSet::new();
        let mut report = CompileReport {
            success: false,
            published: false,
            modules: Vec::new(),
            diagnostics: Vec::new(),
            tree: BTreeMap::new(),
            tree_hash: String::new(),
            inference_requests: 0,
            project_validation_ms: 0,
            total_ms: 0,
        };
        if let Some(e) = &env.offline {
            report.diagnostics.push(
                Diagnostic::warning("LLMC401", "inference", format!("{e} Using the model identity from compiler.lock."))
                    .help("Cached modules can still be reused. Modules that need compiling will fail."),
            );
        }

        for (index, id) in order.iter().enumerate() {
            let spec = graph.get(id).expect("selected from the graph");
            if spec.metadata.imports.iter().any(|d| failed.contains(d)) {
                failed.insert(id.clone());
                report.modules.push(ModuleReport::new(id, Action::Skipped));
                self.emit(Event::Finished(report.modules.last().expect("just pushed")));
                continue;
            }
            let ctx = context_for(spec, &graph, &interfaces, &*self.target).expect("dependencies are compiled first");
            let request = self.request(&ctx);
            let (key, provenance) = self.input_hash(&ctx, &request.hash(), &env);
            let mut module = ModuleReport::new(id, Action::Reused);

            let cached = if read_cache { self.cache.load(&key, &mut report.diagnostics) } else { None };
            let artifact = match cached {
                Some(entry) => Ok(entry.artifact),
                None => {
                    module.action = Action::Compiled;
                    self.emit(Event::Inferring { module: id, position: index + 1, total: order.len() });
                    report.inference_requests += 1;
                    self.compile_module(&ctx, &request, &staging.dir, &mut module).await
                }
            };
            let artifact = match artifact {
                Ok(a) => a,
                Err(e) => {
                    let mut errors = e.into_diagnostics();
                    for d in &mut errors {
                        d.module.get_or_insert_with(|| id.to_string());
                        d.spec_path.get_or_insert_with(|| spec.path.clone());
                    }
                    report.diagnostics.extend(errors);
                    failed.insert(id.clone());
                    module.action = Action::Failed;
                    module.input_hash = key;
                    self.emit(Event::Finished(&module));
                    report.modules.push(module);
                    continue;
                }
            };
            write_staged(&staging.dir, &artifact)?;
            if options.write_cache && module.action == Action::Compiled {
                let entry = CacheEntry { key: key.clone(), artifact: artifact.clone(), provenance };
                self.cache.store(&entry, &mut report.diagnostics)?;
            }
            module.input_hash = key;
            module.artifact_hash = artifact.hash();
            module.interface_hash = artifact.interface.hash();
            module.raw_hash = artifact.raw_hash.clone();
            manifest_modules.insert(id.clone(), manifest_entry(spec, &module));
            interfaces.insert(id.clone(), artifact.interface);
            self.emit(Event::Finished(&module));
            report.modules.push(module);
        }

        if failed.is_empty() {
            let complete = self.retain(&graph, &order, &env, previous.as_ref(), &staging, &mut manifest_modules, &mut report)?;
            write_build_record(&staging.dir, &env.fingerprint, &self.project.config.inference)?;
            report.tree = read_tree(&staging.dir);
            report.tree_hash = tree_hash(&report.tree);
            let proven = previous
                .as_ref()
                .is_some_and(|p| p.complete && p.project_hash == report.tree_hash && p.toolchain_hash == env.target_hash);
            if !proven {
                self.emit(Event::ValidatingProject);
                let t = Instant::now();
                let modules: Vec<_> = manifest_modules.keys().filter_map(|id| graph.get(id)).collect();
                if let Err(e) = self.target.validate_project(&staging.dir, &modules) {
                    report.diagnostics.extend(e.into_diagnostics());
                }
                report.project_validation_ms = t.elapsed().as_millis() as u64;
            }
            report.success = !report.diagnostics.iter().any(|d| d.severity == Severity::Error);
            if report.success && options.publish {
                let generated = self.project.generated_dir();
                if read_tree(&generated) != report.tree {
                    publish(&staging.dir, &generated)?;
                }
                Manifest {
                    compiler_version: crate::COMPILER_VERSION.into(),
                    project_hash: report.tree_hash.clone(),
                    complete,
                    toolchain_hash: env.target_hash.clone(),
                    backend_hash: env.backend_hash.clone(),
                    modules: manifest_modules,
                }
                .save(&self.project.state_dir())?;
                report.published = true;
            }
        }
        report.total_ms = started.elapsed().as_millis() as u64;
        self.log(&report);
        Ok(report)
    }

    /// Carry over modules outside a `--module` selection. Returns whether the
    /// resulting tree covers the whole project with up-to-date artifacts.
    #[allow(clippy::too_many_arguments)]
    fn retain(
        &self,
        graph: &DependencyGraph,
        order: &[ModuleId],
        env: &Environment,
        previous: Option<&Manifest>,
        staging: &Staging,
        modules: &mut BTreeMap<ModuleId, ManifestModule>,
        report: &mut CompileReport,
    ) -> Result<bool> {
        let outside: Vec<_> = graph.order().iter().filter(|id| !order.contains(id)).collect();
        // Artifacts of another model or toolchain do not make a whole build.
        let same_environment = |p: &Manifest| p.toolchain_hash == env.target_hash && p.backend_hash == env.backend_hash;
        let mut complete = outside.is_empty() || previous.is_some_and(|p| p.complete && same_environment(p));
        for id in outside {
            let old = previous.and_then(|p| p.modules.get(id));
            let entry = old.and_then(|m| self.cache.load(&m.input_hash, &mut report.diagnostics));
            let (Some(old), Some(entry)) = (old, entry) else {
                complete = false;
                continue;
            };
            let spec = graph.get(id).expect("in graph");
            complete &= old.source_hash == spec.source_hash();
            write_staged(&staging.dir, &entry.artifact)?;
            modules.insert(id.clone(), old.clone());
            let mut m = ModuleReport::new(id, Action::Retained);
            m.input_hash = old.input_hash.clone();
            m.artifact_hash = old.artifact_hash.clone();
            m.interface_hash = old.interface_hash.clone();
            report.modules.push(m);
        }
        Ok(complete)
    }

    /// One inference request, and no second attempt with a changed prompt.
    async fn compile_module(
        &self,
        ctx: &CompilationContext,
        request: &InferenceRequest,
        staging: &std::path::Path,
        report: &mut ModuleReport,
    ) -> Result<Artifact> {
        let response = self.backend.generate(request).await.map_err(|e| CompileError::from(e.to_diagnostic()))?;
        report.prompt_tokens = response.prompt_tokens;
        report.output_tokens = response.output_tokens;
        report.inference_ms = response.duration_ms;
        report.retries = response.retries;
        report.raw_hash = digest(&response.content);
        let t = Instant::now();
        let result = self.accept(ctx, &response, staging);
        report.validation_ms = t.elapsed().as_millis() as u64;
        if result.is_err() {
            self.keep_rejected(ctx.specification.id(), &response.content);
        }
        result
    }

    /// Turn a raw response into a validated artifact.
    pub fn accept(&self, ctx: &CompilationContext, response: &InferenceResponse, staging: &std::path::Path) -> Result<Artifact> {
        let spec = &ctx.specification;
        let code = match parse_response(&response.content).map_err(|e| CompileError::from(e.to_diagnostic()))? {
            CompilationResponse::Success { code } => code,
            CompilationResponse::Error { diagnostics } => {
                let mut out: Vec<_> = diagnostics
                    .iter()
                    .map(|d| {
                        let ambiguous = d.code.to_uppercase().contains("AMBIGUOUS");
                        let (code, label) = if ambiguous {
                            ("LLMC301", "Ambiguous specification")
                        } else {
                            ("LLMC302", "Model reported a problem")
                        };
                        Diagnostic::error(code, "specification", format!("{label}: {}", d.message))
                            .spec(&spec.path)
                            .module(spec.id())
                            .help("State the required behavior explicitly in the specification.")
                    })
                    .collect();
                if out.is_empty() {
                    out.push(
                        Diagnostic::error("LLMC302", "specification", "The model reported an error without a diagnostic.")
                            .module(spec.id()),
                    );
                }
                return Err(out.into());
            }
        };
        let f = self.target.finalize(&code, ctx, staging)?;
        Ok(Artifact {
            module_id: spec.id().clone(),
            output: spec.output().to_string(),
            content: f.content,
            companions: f.companions,
            interface: f.interface,
            raw_hash: digest(&response.content),
        })
    }

    fn keep_rejected(&self, id: &ModuleId, raw: &str) {
        let dir = self.project.state_dir().join("logs/rejected");
        let code = match parse_response(raw) {
            Ok(CompilationResponse::Success { code }) => code,
            _ => raw.to_string(),
        };
        let path = dir.join(format!("{}.txt", id.as_str().replace('/', "__")));
        if let Err(e) = std::fs::create_dir_all(&dir).and_then(|_| std::fs::write(&path, code)) {
            tracing::warn!("cannot keep rejected output: {e}");
        }
    }

    fn log(&self, report: &CompileReport) {
        let dir = self.project.state_dir().join("logs");
        let text = serde_json::to_string_pretty(report).expect("serializable");
        if let Err(e) = std::fs::create_dir_all(&dir).and_then(|_| std::fs::write(dir.join("last-compile.json"), text)) {
            tracing::warn!("cannot write compile log: {e}");
        }
    }

    /// Compare the current environment with a lockfile.
    pub fn compare_lock(
        &self,
        lock: &Lockfile,
        model: BackendFingerprint,
        toolchain: crate::target::ToolchainFingerprint,
    ) -> Vec<Difference> {
        lock.differences(&Lockfile::capture(model, (&self.project.config.inference).into(), toolchain))
    }
}

fn manifest_entry(spec: &Specification, m: &ModuleReport) -> ManifestModule {
    ManifestModule {
        source_hash: spec.source_hash(),
        input_hash: m.input_hash.clone(),
        artifact_hash: m.artifact_hash.clone(),
        interface_hash: m.interface_hash.clone(),
        output: spec.output().to_string(),
    }
}

/// A private directory for one compilation, removed when dropped.
struct Staging {
    dir: PathBuf,
}

impl Staging {
    fn create(project: &Project) -> Result<Staging> {
        use std::sync::atomic::{AtomicU64, Ordering};
        static NEXT: AtomicU64 = AtomicU64::new(0);
        let n = NEXT.fetch_add(1, Ordering::Relaxed);
        let dir = project.state_dir().join("staging").join(format!("{}-{n}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).map_err(CompileError::io("cannot create staging directory"))?;
        Ok(Staging { dir })
    }
}

impl Drop for Staging {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.dir);
    }
}

/// The file, written into every generated tree, that names the model and the
/// settings that produced it.
pub const BUILD_RECORD: &str = "llmc-build.toml";

#[derive(Serialize)]
struct BuildRecord<'a> {
    compiler: BuildCompiler,
    model: BuildModel<'a>,
    inference: GenerationOptions,
}

#[derive(Serialize)]
struct BuildCompiler {
    version: &'static str,
    prompt_digest: String,
    language_version: u32,
    pipeline_revision: u32,
}

#[derive(Serialize)]
struct BuildModel<'a> {
    backend: &'a str,
    model: &'a str,
    digest: &'a str,
    quantization: &'a str,
    runtime_version: &'a str,
    os: &'a str,
    architecture: &'a str,
    hardware: &'a str,
}

fn write_build_record(
    dir: &std::path::Path,
    model: &BackendFingerprint,
    inference: &crate::config::InferenceConfig,
) -> Result<()> {
    let record = BuildRecord {
        compiler: BuildCompiler {
            version: crate::COMPILER_VERSION,
            prompt_digest: crate::prompt::prompt_digest(),
            language_version: crate::LANGUAGE_VERSION,
            pipeline_revision: crate::PIPELINE_REVISION,
        },
        model: BuildModel {
            backend: &model.backend,
            model: &model.model,
            digest: &model.digest,
            quantization: &model.quantization,
            runtime_version: &model.runtime_version,
            os: &model.os,
            architecture: &model.architecture,
            hardware: &model.hardware,
        },
        inference: GenerationOptions::from(inference),
    };
    let text = format!(
        "# Written by llmc on every build: the compiler, model and settings that produced these files.\n\
         # To compile the same files, use this llmc version and the same model on the same kind of\n\
         # machine, and copy the [inference] values into the [inference] section of compiler.toml.\n{}",
        toml::to_string(&record).expect("build record serializes to TOML")
    );
    std::fs::write(dir.join(BUILD_RECORD), text).map_err(CompileError::io(format!("cannot write {BUILD_RECORD}")))
}
