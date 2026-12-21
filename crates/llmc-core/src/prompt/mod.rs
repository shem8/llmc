//! Deterministic prompt construction from versioned compiler resources.

mod builder;
pub use builder::{Prompt, build, build_node, prompt_digest, resource};

/// Compiler-owned chat template for ChatML models (Qwen and others).
pub const CHATML_TEMPLATE: &str = include_str!("../../../../prompts/templates/chatml.txt");
