//! LLMC: a compiler that treats natural-language specifications as source code.
//!
//! The library is independent of the CLI. [`compiler::Compiler`] owns all
//! orchestration; the language model is only reachable through
//! [`inference::InferenceBackend`] and only ever maps one bounded request to
//! one response.

pub mod artifact;
pub mod build;
pub mod cache;
pub mod compiler;
pub mod config;
pub mod diagnostics;
pub mod graph;
pub mod hashing;
pub mod inference;
pub mod lockfile;
pub mod prompt;
pub mod spec;
pub mod target;

/// Version of the compiler, part of every cache key.
pub const COMPILER_VERSION: &str = env!("CARGO_PKG_VERSION");
/// Version of the specification language and its documented defaults.
pub const LANGUAGE_VERSION: u32 = 1;
/// Bumped whenever the pipeline changes how a response becomes an artifact.
pub const PIPELINE_REVISION: u32 = 1;
