//! `llmc`: compile natural-language specifications into software.

mod commands;
mod host;

use clap::{Parser, Subcommand, ValueEnum};
use std::path::PathBuf;
use std::process::ExitCode;

#[derive(Parser)]
#[command(name = "llmc", version, about = "A compiler whose source language is natural language")]
pub struct Cli {
    /// Project directory containing compiler.toml.
    #[arg(long, short = 'p', global = true, default_value = ".")]
    project: PathBuf,
    /// Fail if the environment differs from compiler.lock.
    #[arg(long, global = true)]
    locked: bool,
    /// Override `inference.base_url` without editing compiler.toml.
    #[arg(long, global = true, env = "LLMC_BASE_URL")]
    base_url: Option<String>,
    /// Save every raw model response to this directory.
    #[arg(long, global = true, value_name = "DIR", conflicts_with = "replay")]
    record: Option<PathBuf>,
    /// Read raw model responses from this directory instead of a model.
    #[arg(long, global = true, value_name = "DIR")]
    replay: Option<PathBuf>,
    #[command(subcommand)]
    command: Command,
}

#[derive(clap::Args, Clone, Default)]
pub struct CompileArgs {
    /// Compile one module, its dependencies and its consumers.
    #[arg(long, value_name = "ID")]
    module: Option<String>,
    /// Rebuild the generated tree from scratch. Cached artifacts may be reused.
    #[arg(long)]
    clean: bool,
    /// Do not read cached artifacts; run inference for every module.
    #[arg(long)]
    no_cache: bool,
}

#[derive(Subcommand)]
enum Command {
    /// Create a new project in the project directory.
    Init {
        #[arg(long, default_value = "react", value_parser = ["react"])]
        target: String,
    },
    /// Compile specifications into the generated tree.
    Compile(CompileArgs),
    /// Validate metadata, contracts and the graph without inference.
    Check,
    /// Compile, then build the production application.
    Build(CompileArgs),
    /// Compile, serve the application and recompile on change.
    Dev {
        #[arg(long, default_value_t = 5173)]
        port: u16,
    },
    /// Compile, then run generated and acceptance tests.
    Test {
        /// Skip browser tests.
        #[arg(long)]
        no_browser: bool,
    },
    /// Export the dependency graph.
    Graph {
        #[arg(long, value_enum, default_value_t = GraphFormat::Dot)]
        format: GraphFormat,
    },
    /// Show what a compilation would do.
    Plan {
        #[arg(long)]
        module: Option<String>,
        #[arg(long)]
        json: bool,
    },
    /// Show the exact prompt, options and hashes of a module.
    Inspect {
        module: String,
        #[arg(long)]
        json: bool,
    },
    /// Repeat cache-free compilations and compare every hash.
    Verify {
        #[arg(long, default_value_t = 2, value_parser = clap::value_parser!(u32).range(2..))]
        runs: u32,
        /// Limit to one module, its dependencies and its consumers.
        #[arg(long)]
        module: Option<String>,
        /// Write the complete result as JSON.
        #[arg(long, value_name = "FILE")]
        output: Option<PathBuf>,
    },
    /// Remove generated artifacts.
    Clean {
        /// Also clear the artifact cache.
        #[arg(long)]
        cache: bool,
    },
    /// Model information.
    Model {
        #[command(subcommand)]
        command: ModelCommand,
    },
    /// Create or update compiler.lock.
    Lock,
}

#[derive(Subcommand)]
enum ModelCommand {
    /// Show the effective model fingerprint.
    Info,
}

#[derive(Clone, Copy, ValueEnum)]
enum GraphFormat {
    Dot,
    Json,
}

#[tokio::main]
async fn main() -> ExitCode {
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::try_from_env("LLMC_LOG").unwrap_or_else(|_| "warn".into()))
        .with_writer(std::io::stderr)
        .without_time()
        .init();
    let cli = Cli::parse();
    match commands::run(cli).await {
        Ok(code) => code,
        Err(e) => {
            commands::print_diagnostics(&e.into_diagnostics());
            ExitCode::FAILURE
        }
    }
}
