use super::*;
use std::sync::Mutex;

type Handler = dyn Fn(&InferenceRequest) -> Result<InferenceResponse, InferenceError> + Send + Sync;

/// Deterministic in-process backend for tests. Records every request.
pub struct MockBackend {
    handler: Box<Handler>,
    requests: Mutex<Vec<String>>,
    pub model_digest: String,
}

impl MockBackend {
    pub fn new(handler: impl Fn(&InferenceRequest) -> Result<InferenceResponse, InferenceError> + Send + Sync + 'static) -> Self {
        MockBackend { handler: Box::new(handler), requests: Mutex::default(), model_digest: "sha256:mock".into() }
    }
    /// A successful response carrying `code`.
    pub fn success(code: &str) -> Result<InferenceResponse, InferenceError> {
        let content = serde_json::to_string(&CompilationResponse::Success { code: code.into() }).expect("serializable");
        Ok(InferenceResponse { content, ..Default::default() })
    }
    /// Rendered prompts of all requests so far.
    pub fn requests(&self) -> Vec<String> {
        self.requests.lock().expect("not poisoned").clone()
    }
}

#[async_trait::async_trait]
impl InferenceBackend for MockBackend {
    async fn generate(&self, request: &InferenceRequest) -> Result<InferenceResponse, InferenceError> {
        self.requests.lock().expect("not poisoned").push(request.prompt.user.clone());
        (self.handler)(request)
    }
    async fn fingerprint(&self) -> Result<BackendFingerprint, InferenceError> {
        Ok(BackendFingerprint {
            backend: "mock".into(),
            model: "mock".into(),
            digest: self.model_digest.clone(),
            weights_digest: UNKNOWN.into(),
            quantization: UNKNOWN.into(),
            runtime_version: "1".into(),
            template_digest: UNKNOWN.into(),
            os: UNKNOWN.into(),
            architecture: UNKNOWN.into(),
            hardware: UNKNOWN.into(),
            execution_backend: UNKNOWN.into(),
        })
    }
}
