//! Reproducibility benchmarks. Every generation here is a real inference
//! request: neither the artifact cache nor recordings are ever consulted.

use clap::{Parser, ValueEnum};
use llmc_core::artifact::write_staged;
use llmc_core::compiler::{Action, CompileOptions, Compiler};
use llmc_core::config::Project;
use llmc_core::diagnostics::{CompileError, render};
use llmc_core::hashing::digest;
use llmc_core::inference::{InferenceBackend, InferenceRequest, InferenceResponse, OllamaBackend};
use llmc_core::target::TypeScriptReactTarget;
use serde::Serialize;
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::time::Duration;

#[derive(Parser)]
#[command(about = "Measure whether identical compilation inputs produce identical artifacts")]
struct Args {
    /// Fixture project to measure.
    #[arg(long, default_value = "benchmarks/fixtures")]
    project: PathBuf,
    #[arg(long, value_enum, value_delimiter = ',', default_value = "correctness,identical")]
    experiments: Vec<Experiment>,
    /// Modules to repeat; all modules when omitted.
    #[arg(long, value_delimiter = ',')]
    modules: Vec<String>,
    /// Generations per module and experiment.
    #[arg(long, default_value_t = 10)]
    runs: usize,
    #[arg(long, env = "LLMC_BASE_URL")]
    base_url: Option<String>,
    /// Start and stop a private `ollama serve` on this port. Required for `restart`.
    #[arg(long)]
    manage_port: Option<u16>,
    /// Measure without evicting the backend's prompt prefix cache.
    #[arg(long)]
    no_isolation: bool,
    #[arg(long, default_value = "benchmarks/results")]
    results: PathBuf,
    /// File name of the result, without extension.
    #[arg(long, default_value = "smoke")]
    name: String,
}

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, ValueEnum, Serialize)]
#[serde(rename_all = "lowercase")]
enum Experiment {
    /// One first-attempt compilation of every fixture.
    Correctness,
    /// The same request repeated back to back.
    Identical,
    /// Requests interleaved with those of other modules.
    Alternating,
    /// The model is unloaded before every request.
    Reload,
    /// The Ollama process is restarted before every request.
    Restart,
}

#[derive(Serialize)]
struct Sample {
    raw: String,
    /// Absent when the response did not pass validation.
    canonical: Option<String>,
    milliseconds: u64,
    prompt_tokens: u64,
    output_tokens: u64,
}

#[derive(Serialize)]
struct Series {
    experiment: Experiment,
    module: String,
    kind: &'static str,
    generations: usize,
    unique_raw: usize,
    unique_canonical: usize,
    rejected: usize,
    mean_ms: u64,
    p50_ms: u64,
    p95_ms: u64,
    prompt_tokens: u64,
    output_tokens: u64,
    /// Byte offset at which the first differing raw response diverges.
    #[serde(skip_serializing_if = "Option::is_none")]
    first_divergence: Option<usize>,
    samples: Vec<Sample>,
}

#[derive(Serialize)]
struct Correctness {
    modules: usize,
    attempted: usize,
    accepted: usize,
    /// Module to diagnostic codes, for rejected first attempts.
    rejected: BTreeMap<String, Vec<String>>,
    skipped: Vec<String>,
    inference_requests: u64,
    total_ms: u64,
}

/// A server owned by this process, killed when dropped.
struct Server(Child);

impl Server {
    /// Fails when another server already answers on the port: the experiment
    /// would then measure that one and never restart it.
    fn start(port: u16) -> std::io::Result<Server> {
        std::net::TcpListener::bind(("127.0.0.1", port))?;
        Command::new("ollama")
            .arg("serve")
            .env("OLLAMA_HOST", format!("127.0.0.1:{port}"))
            .env("OLLAMA_NUM_PARALLEL", "1")
            .env("OLLAMA_MAX_LOADED_MODELS", "1")
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map(Server)
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        // SIGTERM lets Ollama stop its runner process; SIGKILL would orphan it.
        let _ = Command::new("kill").arg(self.0.id().to_string()).status();
        let _ = self.0.wait();
    }
}

async fn wait_until_ready(backend: &OllamaBackend) {
    for _ in 0..100 {
        if backend.fingerprint().await.is_ok() {
            return;
        }
        tokio::time::sleep(Duration::from_millis(200)).await;
    }
    panic!("the inference backend did not become ready");
}

fn fail(e: CompileError) -> ! {
    for d in e.into_diagnostics() {
        eprintln!("{}", render(&d, false));
    }
    std::process::exit(1)
}

#[tokio::main]
async fn main() {
    let args = Args::parse();
    let mut project = Project::load(&args.project).unwrap_or_else(|e| fail(e));
    if let Some(url) = &args.base_url {
        project.config.inference.base_url = url.clone();
    }
    if let Some(port) = args.manage_port {
        project.config.inference.base_url = format!("http://127.0.0.1:{port}");
    }
    // Dependencies come from the artifacts of the correctness run, which are
    // cached under the isolated options. Only measured requests drop isolation.
    project.config.inference.isolate_prompt_cache = true;
    assert!(
        args.manage_port.is_some() || !args.experiments.contains(&Experiment::Restart),
        "the restart experiment needs --manage-port, so that it never restarts a server it does not own"
    );
    let mut server = args.manage_port.map(|p| Server::start(p).expect("start ollama on a free port"));
    let backend = OllamaBackend::new(project.config.inference.clone());
    wait_until_ready(&backend).await;

    let link = project.root.join("node_modules");
    if !link.exists() {
        std::os::unix::fs::symlink(Path::new(&project.config.target.toolchain).join("node_modules"), &link)
            .expect("link node_modules");
    }
    let compiler = Compiler::new(
        project.clone(),
        Box::new(TypeScriptReactTarget::new(&project)),
        Box::new(OllamaBackend::new(project.config.inference.clone())),
    );

    let mut correctness = None;
    if args.experiments.contains(&Experiment::Correctness) {
        compiler.cache().clear().expect("clear fixture cache");
        let r = compiler.compile(&CompileOptions { clean: true, ..Default::default() }).await.unwrap_or_else(|e| fail(e));
        let mut rejected: BTreeMap<String, Vec<String>> = BTreeMap::new();
        for d in &r.diagnostics {
            eprintln!("{}", render(d, false));
            rejected.entry(d.module.clone().unwrap_or_default()).or_default().push(d.code.clone());
        }
        correctness = Some(Correctness {
            modules: r.modules.len(),
            attempted: r.modules.len() - r.count(Action::Skipped),
            accepted: r.count(Action::Compiled),
            rejected,
            skipped: r.modules.iter().filter(|m| m.action == Action::Skipped).map(|m| m.module.to_string()).collect(),
            inference_requests: r.inference_requests,
            total_ms: r.total_ms,
        });
    }

    // Dependencies of every measured module, from its validated artifacts.
    let tree = project.state_dir().join("bench-tree");
    let _ = std::fs::remove_dir_all(&tree);
    std::fs::create_dir_all(&tree).expect("create bench tree");
    let all = compiler.contexts().await.unwrap_or_else(|e| fail(e));
    for a in all.iter().filter_map(|(_, _, a)| a.as_ref()) {
        write_staged(&tree, a).unwrap_or_else(|e| fail(e));
    }
    let mut selected: Vec<_> = all
        .into_iter()
        .filter(|(c, _, _)| args.modules.is_empty() || args.modules.iter().any(|m| m == c.specification.id().as_str()))
        .collect();
    for m in &args.modules {
        assert!(
            selected.iter().any(|(c, _, _)| m == c.specification.id().as_str()),
            "{m} cannot be measured: it is unknown, or its dependencies are not cached; run the correctness experiment first"
        );
    }
    for (_, request, _) in &mut selected {
        request.options.isolate_prompt_cache = !args.no_isolation;
    }

    let mut series = Vec::new();
    for &experiment in args.experiments.iter().filter(|e| **e != Experiment::Correctness) {
        let order: Vec<usize> = match experiment {
            Experiment::Alternating => (0..args.runs).flat_map(|_| 0..selected.len()).collect(),
            _ => (0..selected.len()).flat_map(|i| std::iter::repeat_n(i, args.runs)).collect(),
        };
        let mut responses: Vec<Vec<InferenceResponse>> = vec![Vec::new(); selected.len()];
        for (n, &i) in order.iter().enumerate() {
            let (ctx, request, _): &(_, InferenceRequest, _) = &selected[i];
            eprintln!("{}/{} {}", n + 1, order.len(), ctx.specification.id());
            if experiment == Experiment::Reload {
                backend.unload().await.expect("unload model");
            }
            if experiment == Experiment::Restart {
                drop(server.take());
                server = Some(Server::start(args.manage_port.expect("checked above")).expect("restart ollama"));
                wait_until_ready(&backend).await;
            }
            match backend.generate(request).await {
                Ok(r) => responses[i].push(r),
                Err(e) => panic!("{}: {e}", ctx.specification.id()),
            }
        }
        for (i, all) in responses.iter().enumerate() {
            let (ctx, ..) = &selected[i];
            // Identical raw responses canonicalize identically; validate each once.
            let mut canonical: BTreeMap<String, Option<String>> = BTreeMap::new();
            let samples: Vec<Sample> = all
                .iter()
                .map(|r| {
                    let raw = digest(&r.content);
                    let c = canonical
                        .entry(raw.clone())
                        .or_insert_with(|| compiler.accept(ctx, r, &tree).ok().map(|a| a.hash()))
                        .clone();
                    Sample {
                        raw,
                        canonical: c,
                        milliseconds: r.duration_ms,
                        prompt_tokens: r.prompt_tokens,
                        output_tokens: r.output_tokens,
                    }
                })
                .collect();
            let mut times: Vec<u64> = samples.iter().map(|s| s.milliseconds).collect();
            times.sort();
            let at = |q: f64| times[((times.len() - 1) as f64 * q).round() as usize];
            let mut forms: Vec<_> = canonical.values().collect();
            forms.sort();
            forms.dedup();
            let first = &all[0].content;
            series.push(Series {
                experiment,
                module: ctx.specification.id().to_string(),
                kind: ctx.specification.kind().as_str(),
                generations: samples.len(),
                unique_raw: canonical.len(),
                unique_canonical: forms.len(),
                rejected: samples.iter().filter(|s| s.canonical.is_none()).count(),
                mean_ms: times.iter().sum::<u64>() / times.len() as u64,
                p50_ms: at(0.5),
                p95_ms: at(0.95),
                prompt_tokens: samples[0].prompt_tokens,
                output_tokens: samples[0].output_tokens,
                first_divergence: all
                    .iter()
                    .find(|r| r.content != *first)
                    .map(|r| r.content.bytes().zip(first.bytes()).take_while(|(a, b)| a == b).count()),
                samples,
            });
        }
    }

    let mut options = llmc_core::inference::GenerationOptions::from(&project.config.inference);
    options.isolate_prompt_cache = !args.no_isolation;
    let result = serde_json::json!({
        "name": args.name,
        "fingerprint": backend.fingerprint().await.expect("fingerprint"),
        "options": options,
        "promptDigest": llmc_core::prompt::prompt_digest(),
        "correctness": correctness,
        "series": series,
    });
    std::fs::create_dir_all(&args.results).expect("create results directory");
    let file = args.results.join(format!("{}.json", args.name));
    std::fs::write(&file, format!("{result:#}\n")).expect("write results");

    if let Some(c) = &correctness {
        println!("first attempt: {}/{} accepted, {} skipped", c.accepted, c.attempted, c.skipped.len());
    }
    println!("{:<12} {:<28} {:>5} {:>5} {:>6} {:>9} {:>8}", "experiment", "module", "runs", "raw", "canon", "rejected", "mean s");
    for s in &series {
        let name = serde_json::to_value(s.experiment).expect("serializable");
        println!(
            "{:<12} {:<28} {:>5} {:>5} {:>6} {:>9} {:>8.1}",
            name.as_str().unwrap_or_default(),
            s.module,
            s.generations,
            s.unique_raw,
            s.unique_canonical,
            s.rejected,
            s.mean_ms as f64 / 1000.0
        );
    }
    println!("wrote {}", file.display());
}
