use crate::host::{self, Host};
use crate::{Cli, Command, CompileArgs, GraphFormat, ModelCommand};
use llmc_core::artifact::Manifest;
use llmc_core::build::PlanAction;
use llmc_core::compiler::{Action, CompileOptions, CompileReport, Compiler, Event};
use llmc_core::config::{CONFIG_FILE, Config, Project};
use llmc_core::diagnostics::{CompileError, Diagnostic, Result, render};
use llmc_core::hashing::short;
use llmc_core::inference::{InferenceBackend, OllamaBackend, RecordingBackend, ReplayBackend, WorkersAiBackend};
use llmc_core::lockfile::{LOCK_FILE, Lockfile};
use llmc_core::spec::ModuleId;
use llmc_core::target::{EMBEDDED_TOOLCHAIN, Toolchain, TypeScriptReactTarget};
use std::collections::{BTreeMap, BTreeSet};
use std::io::{IsTerminal, Write};
use std::process::ExitCode;
use std::time::Duration;

pub fn print_diagnostics(diagnostics: &[Diagnostic]) {
    let color = std::io::stderr().is_terminal();
    for d in diagnostics {
        eprintln!("{}", render(d, color).trim_end());
    }
}

fn compiler(cli: &Cli) -> Result<Compiler> {
    let mut project = Project::load(&cli.project)?;
    if let Some(url) = &cli.base_url {
        project.config.inference.base_url = url.clone();
    }
    let live = || -> Box<dyn InferenceBackend> {
        let config = project.config.inference.clone();
        if config.backend == "workers-ai" {
            Box::new(WorkersAiBackend::new(config))
        } else {
            Box::new(OllamaBackend::new(config))
        }
    };
    let backend = match (&cli.record, &cli.replay) {
        (_, Some(dir)) => Box::new(ReplayBackend { dir: dir.clone() }),
        (Some(dir), _) => Box::new(RecordingBackend { inner: live(), dir: dir.clone() }) as Box<dyn InferenceBackend>,
        _ => live(),
    };
    let target = Box::new(TypeScriptReactTarget::new(&project));
    Ok(Compiler::new(project, target, backend).observe(progress))
}

fn progress(event: &Event<'_>) {
    match event {
        Event::Inferring { module, position, total } => eprintln!("  [{position:>2}/{total}] compiling  {module}"),
        Event::Finished(m) => match m.action {
            Action::Compiled => eprintln!(
                "          ok         {} {} ({} tokens, {:.1}s)",
                m.module,
                short(&m.artifact_hash),
                m.output_tokens,
                m.inference_ms as f64 / 1000.0
            ),
            Action::Failed => eprintln!("          FAILED     {}", m.module),
            Action::Skipped => eprintln!("          skipped    {} (a dependency failed)", m.module),
            Action::Reused | Action::Retained => {}
        },
        Event::ValidatingProject => eprintln!("  type-checking the generated project"),
    }
}

/// Apply the lockfile policy. Returns an error only in `--locked` mode.
async fn check_lock(cli: &Cli, c: &Compiler) -> Result<()> {
    let project = c.project();
    let Some(lock) = Lockfile::load(&project.root)? else {
        if cli.locked {
            return Err(Diagnostic::error("LLMC501", "lockfile", format!("--locked was given but there is no {LOCK_FILE}."))
                .help("Create it with `llmc lock`.")
                .into());
        }
        return Ok(());
    };
    let model = match c.backend().fingerprint().await {
        Ok(f) => f,
        // Reported by the compilation itself, which can still use the cache.
        Err(_) if !cli.locked => return Ok(()),
        Err(e) => return Err(e.to_diagnostic().into()),
    };
    let differences = c.compare_lock(&lock, model, Toolchain::new(project.toolchain_dir()).fingerprint()?);
    if differences.is_empty() {
        return Ok(());
    }
    let list = differences.iter().map(|d| format!("\n  {}: {} -> {}", d.field, d.locked, d.current)).collect::<String>();
    let message = format!("The environment differs from {LOCK_FILE}:{list}");
    let help = "Run `llmc lock` to accept the current environment.";
    if cli.locked {
        return Err(Diagnostic::error("LLMC501", "lockfile", message).help(help).into());
    }
    print_diagnostics(&[Diagnostic::warning("LLMC501", "lockfile", message).help(help)]);
    Ok(())
}

async fn compile(cli: &Cli, c: &Compiler, args: &CompileArgs) -> Result<CompileReport> {
    check_lock(cli, c).await?;
    host::link_node_modules(c.project())?;
    let options = CompileOptions {
        module: args.module.as_deref().map(ModuleId::from),
        clean: args.clean,
        read_cache: !args.no_cache,
        ..Default::default()
    };
    let report = c.compile(&options).await?;
    if report.success {
        print_diagnostics(&report.diagnostics);
    }
    let summary = format!(
        "{} compiled, {} reused, {} failed, {} skipped; {} inference requests in {:.1}s",
        report.count(Action::Compiled),
        report.count(Action::Reused) + report.count(Action::Retained),
        report.count(Action::Failed),
        report.count(Action::Skipped),
        report.inference_requests,
        report.total_ms as f64 / 1000.0
    );
    if report.success {
        println!("{summary}\ntree {}", report.tree_hash);
    } else {
        eprintln!("{summary}\nThe previous generated tree was left unchanged.");
    }
    report.into_result()
}

pub async fn run(cli: Cli) -> Result<ExitCode> {
    match &cli.command {
        Command::Init { .. } => init(&cli)?,
        Command::Compile(args) => {
            compile(&cli, &compiler(&cli)?, args).await?;
        }
        Command::Check => {
            let graph = compiler(&cli)?.check()?;
            println!("{} modules, no problems found", graph.order().len());
        }
        Command::Build(args) => {
            let c = compiler(&cli)?;
            compile(&cli, &c, args).await?;
            for build in Host::prepare(c.project(), &c.check()?)?.vite_builds() {
                host::run(build, "vite build")?;
            }
        }
        Command::Dev { port } => dev(&cli, *port).await?,
        Command::Test { no_browser } => test(&cli, *no_browser).await?,
        Command::Graph { format } => {
            let graph = compiler(&cli)?.check()?;
            match format {
                GraphFormat::Dot => print!("{}", graph.to_dot()),
                GraphFormat::Json => println!("{:#}", graph.to_json()),
            }
        }
        Command::Plan { module, json } => {
            let plan = compiler(&cli)?.plan(module.as_deref().map(ModuleId::from).as_ref()).await?;
            if *json {
                println!("{}", serde_json::to_string_pretty(&plan).expect("serializable"));
            } else {
                for e in &plan {
                    let action = match e.action {
                        PlanAction::Reuse => "REUSE",
                        PlanAction::Recompile => "RECOMPILE",
                        PlanAction::Pending => "PENDING",
                    };
                    let reason = if e.action == PlanAction::Reuse { String::new() } else { format!("  {}", e.reason) };
                    println!("{action:<10} {}{reason}", e.module);
                }
            }
        }
        Command::Inspect { module, json } => {
            let i = compiler(&cli)?.inspect(&ModuleId::from(module.as_str())).await?;
            if *json {
                println!("{}", serde_json::to_string_pretty(&i).expect("serializable"));
            } else {
                println!("module          {}", i.module);
                println!("cache key       {}", i.input_hash);
                println!("request         {}", i.request_hash);
                println!("artifact        {}", i.cached_artifact_hash.as_deref().unwrap_or("not compiled for these inputs"));
                println!("interface       {}", i.cached_interface_hash.as_deref().unwrap_or("-"));
                println!("options         {}", serde_json::to_string(&i.request.options).expect("serializable"));
                println!("\n{}", i.rendered_prompt);
            }
        }
        Command::Verify { runs, module, output } => return verify(&cli, *runs, module.as_deref(), output.as_deref()).await,
        Command::Clean { cache } => {
            let project = Project::load(&cli.project)?;
            for dir in [project.config.project.generated_dir.as_str(), "dist", ".llmc/host", ".llmc/staging"] {
                if host::remove_derived(&project, dir)? {
                    println!("removed {dir}");
                }
            }
            let manifest = Manifest::path(&project.state_dir());
            if manifest.exists() {
                std::fs::remove_file(&manifest).map_err(CompileError::io("cannot remove manifest"))?;
            }
            if *cache && host::remove_derived(&project, &project.config.project.cache_dir)? {
                println!("removed {}", project.config.project.cache_dir);
            }
        }
        Command::Model { command: ModelCommand::Info } => {
            let f = compiler(&cli)?.backend().fingerprint().await.map_err(|e| CompileError::from(e.to_diagnostic()))?;
            print!("{}", toml::to_string(&f).expect("serializable"));
            println!("fingerprint = \"{}\"", f.hash());
        }
        Command::Lock => {
            let c = compiler(&cli)?;
            let model = c.backend().fingerprint().await.map_err(|e| CompileError::from(e.to_diagnostic()))?;
            let project = c.project();
            let lock = Lockfile::capture(
                model,
                (&project.config.inference).into(),
                Toolchain::new(project.toolchain_dir()).fingerprint()?,
            );
            lock.save(&project.root)?;
            println!("wrote {LOCK_FILE}");
            for field in lock.unknown_fields() {
                println!("unknown: {field}");
            }
        }
    }
    Ok(ExitCode::SUCCESS)
}

async fn test(cli: &Cli, no_browser: bool) -> Result<()> {
    let c = compiler(cli)?;
    compile(cli, &c, &CompileArgs::default()).await?;
    let host = Host::prepare(c.project(), &c.check()?)?;
    host::run(host.vitest(), "vitest")?;
    if !no_browser && c.project().root.join("tests/acceptance").is_dir() {
        for build in host.vite_builds() {
            host::run(build, "vite build")?;
        }
        host::run(host.playwright(), "playwright")?;
    }
    Ok(())
}

async fn dev(cli: &Cli, port: u16) -> Result<()> {
    use notify::{EventKind, RecursiveMode, Watcher};
    let c = compiler(cli)?;
    // The server starts after the first successful compilation, so a mistake
    // in the first build can be fixed without restarting the command.
    let serve = async |server: &mut Option<std::process::Child>| -> Result<()> {
        compile(cli, &c, &CompileArgs::default()).await?;
        if server.is_none() {
            let mut vite = Host::prepare(c.project(), &c.check()?)?.vite_dev(port);
            *server = Some(vite.spawn().map_err(CompileError::io("cannot start vite"))?);
        }
        Ok(())
    };
    let mut server = None;

    let (tx, mut rx) = tokio::sync::mpsc::unbounded_channel();
    let watch_error = |e: notify::Error| CompileError::from(Diagnostic::error("LLMC505", "watch", e.to_string()));
    let mut watcher = notify::recommended_watcher(move |e: notify::Result<notify::Event>| {
        if e.is_ok_and(|e| !matches!(e.kind, EventKind::Access(_))) {
            let _ = tx.send(());
        }
    })
    .map_err(watch_error)?;
    watcher.watch(&c.project().spec_dir(), RecursiveMode::Recursive).map_err(watch_error)?;
    if let Err(e) = serve(&mut server).await {
        print_diagnostics(&e.into_diagnostics());
    }
    eprintln!("watching {}", c.project().config.project.spec_dir);

    loop {
        tokio::select! {
            changed = rx.recv() => {
                if changed.is_none() { break }
                // Editors write in bursts; wait until the tree is quiet.
                while tokio::time::timeout(Duration::from_millis(300), rx.recv()).await.is_ok_and(|e| e.is_some()) {}
                eprintln!("\nspecifications changed");
                if let Err(e) = serve(&mut server).await {
                    print_diagnostics(&e.into_diagnostics());
                }
            }
            _ = tokio::signal::ctrl_c() => break,
            _ = tokio::time::sleep(Duration::from_secs(1)) => {
                if let Some(Ok(Some(status))) = server.as_mut().map(|s| s.try_wait()) {
                    return Err(Diagnostic::error("LLMC505", "target tooling", format!("The vite server stopped ({status}).")).into());
                }
            }
        }
    }
    if let Some(mut server) = server {
        let _ = server.kill();
        let _ = server.wait();
    }
    Ok(())
}

async fn verify(cli: &Cli, runs: u32, module: Option<&str>, output: Option<&std::path::Path>) -> Result<ExitCode> {
    let c = compiler(cli)?;
    if !c.backend().performs_inference() {
        return Err(Diagnostic::error(
            "LLMC506",
            "verification",
            "Replayed responses cannot show that inference is reproducible.",
        )
        .help("Run `llmc verify` with a live backend.")
        .into());
    }
    check_lock(cli, &c).await?;
    host::link_node_modules(c.project())?;
    let options =
        CompileOptions { module: module.map(ModuleId::from), clean: true, read_cache: false, write_cache: false, publish: false };
    let mut reports = Vec::new();
    for run in 1..=runs {
        eprintln!("run {run}/{runs}");
        reports.push(c.compile(&options).await?.into_result()?);
    }
    let unique = |f: &dyn Fn(&llmc_core::compiler::ModuleReport) -> String| {
        let mut seen: BTreeMap<String, BTreeSet<String>> = BTreeMap::new();
        for m in reports.iter().flat_map(|r| &r.modules).filter(|m| m.action == Action::Compiled) {
            seen.entry(m.module.to_string()).or_default().insert(f(m));
        }
        seen
    };
    let raw = unique(&|m| m.raw_hash.clone());
    let canonical = unique(&|m| m.artifact_hash.clone());
    println!("{:<34} {:>10} {:>10}", "module", "raw", "canonical");
    for (id, hashes) in &canonical {
        println!("{id:<34} {:>10} {:>10}", raw[id].len(), hashes.len());
    }
    let trees: BTreeSet<_> = reports.iter().map(|r| r.tree_hash.clone()).collect();
    let stable = trees.len() == 1;
    println!(
        "\n{} unique generated tree(s) across {runs} cache-free runs: {}",
        trees.len(),
        if stable { "reproducible" } else { "NOT reproducible" }
    );
    if let Some(path) = output {
        let value = serde_json::json!({ "runs": runs, "reproducible": stable, "trees": trees, "rawOutputs": raw, "artifacts": canonical, "reports": reports });
        std::fs::write(path, format!("{value:#}\n")).map_err(CompileError::io("cannot write verification result"))?;
    }
    let _ = std::io::stdout().flush();
    Ok(if stable { ExitCode::SUCCESS } else { ExitCode::FAILURE })
}

fn init(cli: &Cli) -> Result<()> {
    let root = &cli.project;
    if root.join(CONFIG_FILE).exists() {
        return Err(Diagnostic::error("LLMC001", "init", format!("{} already contains a {CONFIG_FILE}.", root.display())).into());
    }
    let absolute = std::path::absolute(root).map_err(CompileError::io("cannot resolve project directory"))?;
    let name = absolute.file_name().map_or("app".into(), |n| n.to_string_lossy().replace(['"', '\\'], "-"));
    let config = include_str!("../templates/compiler.toml").replace("{{name}}", &name);
    Config::parse(CONFIG_FILE, &config)?;
    let starter = [
        (CONFIG_FILE, config.as_str()),
        ("spec/app.md", include_str!("../templates/app.md")),
        ("spec/styles/theme.md", include_str!("../templates/theme.md")),
        ("spec/styles/global.md", include_str!("../templates/global.md")),
        (".gitignore", "node_modules\n.llmc/\ndist/\n"),
    ];
    let toolchain = EMBEDDED_TOOLCHAIN.iter().map(|(p, t)| (format!("toolchain/{p}"), *t));
    for (path, text) in starter.into_iter().map(|(p, t)| (p.to_string(), t)).chain(toolchain) {
        let file = root.join(&path);
        if file.exists() {
            println!("kept existing {path}");
            continue;
        }
        std::fs::create_dir_all(file.parent().expect("has a parent"))
            .and_then(|_| std::fs::write(&file, text))
            .map_err(CompileError::io(format!("cannot write {path}")))?;
    }
    println!("Created an LLMC project. Next:\n  pnpm install --frozen-lockfile --dir toolchain\n  llmc lock\n  llmc dev");
    Ok(())
}
