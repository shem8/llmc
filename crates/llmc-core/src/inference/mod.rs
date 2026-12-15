//! Replaceable inference backends.

mod backend;
mod mock;
mod ollama;
mod recording;
mod workers_ai;

pub use backend::*;
pub use mock::MockBackend;
pub use ollama::OllamaBackend;
pub use recording::{RecordingBackend, ReplayBackend};
pub use workers_ai::WorkersAiBackend;
