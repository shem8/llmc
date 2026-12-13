//! Record raw responses to disk, and replay them without a model.
//!
//! Recordings let a checkout be compiled (parsing, validation, contracts and
//! all) on a machine without the model. They are keyed by the exact request,
//! so any change to a specification or prompt misses.

use super::*;
use std::path::{Path, PathBuf};

const FINGERPRINT: &str = "fingerprint.json";

fn entry(dir: &Path, request: &InferenceRequest) -> PathBuf {
    let hash = request.hash();
    dir.join(format!("{}.json", hash.trim_start_matches("sha256:")))
}

pub struct RecordingBackend {
    pub inner: Box<dyn InferenceBackend>,
    pub dir: PathBuf,
}

impl RecordingBackend {
    fn save(&self, path: &Path, value: &impl serde::Serialize) {
        let text = serde_json::to_string_pretty(value).expect("serializable") + "\n";
        if let Err(e) = std::fs::create_dir_all(&self.dir).and_then(|_| std::fs::write(path, text)) {
            tracing::warn!("cannot write recording {}: {e}", path.display());
        }
    }
}

#[async_trait::async_trait]
impl InferenceBackend for RecordingBackend {
    async fn generate(&self, request: &InferenceRequest) -> Result<InferenceResponse, InferenceError> {
        let response = self.inner.generate(request).await?;
        self.save(&entry(&self.dir, request), &response);
        Ok(response)
    }
    async fn fingerprint(&self) -> Result<BackendFingerprint, InferenceError> {
        let f = self.inner.fingerprint().await?;
        self.save(&self.dir.join(FINGERPRINT), &f);
        Ok(f)
    }
}

pub struct ReplayBackend {
    pub dir: PathBuf,
}

#[async_trait::async_trait]
impl InferenceBackend for ReplayBackend {
    async fn generate(&self, request: &InferenceRequest) -> Result<InferenceResponse, InferenceError> {
        let text = std::fs::read_to_string(entry(&self.dir, request)).map_err(|_| InferenceError::NotRecorded(request.hash()))?;
        serde_json::from_str(&text).map_err(|e| InferenceError::InvalidResponse(e.to_string()))
    }
    async fn fingerprint(&self) -> Result<BackendFingerprint, InferenceError> {
        std::fs::read_to_string(self.dir.join(FINGERPRINT))
            .ok()
            .and_then(|t| serde_json::from_str(&t).ok())
            .ok_or_else(|| InferenceError::NotRecorded(FINGERPRINT.into()))
    }
    fn performs_inference(&self) -> bool {
        false
    }
}
