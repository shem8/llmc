use crate::config::InferenceConfig;
use crate::diagnostics::Diagnostic;
use crate::prompt::Prompt;
use async_trait::async_trait;
use serde::{Deserialize, Serialize};

/// The only capability the compiler has to reach a language model: one
/// self-contained request in, one response out.
#[async_trait]
pub trait InferenceBackend: Send + Sync {
    async fn generate(&self, request: &InferenceRequest) -> Result<InferenceResponse, InferenceError>;
    async fn fingerprint(&self) -> Result<BackendFingerprint, InferenceError>;
    /// False for backends that replay stored output. Such backends cannot
    /// provide evidence about reproducibility.
    fn performs_inference(&self) -> bool {
        true
    }
}

/// Exactly the inputs that may influence a response.
#[derive(Debug, Clone, Serialize)]
pub struct InferenceRequest {
    pub prompt: Prompt,
    pub output_schema: serde_json::Value,
    pub options: GenerationOptions,
}

impl InferenceRequest {
    pub fn new(prompt: Prompt, config: &InferenceConfig) -> Self {
        InferenceRequest { prompt, output_schema: output_schema(), options: GenerationOptions::from(config) }
    }
    pub fn hash(&self) -> String {
        crate::hashing::digest_json(self)
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct GenerationOptions {
    pub model: String,
    pub prompt_template: String,
    pub isolate_prompt_cache: bool,
    pub temperature: f64,
    pub seed: u64,
    pub top_k: u32,
    pub top_p: f64,
    pub repeat_penalty: f64,
    pub num_ctx: u32,
    pub num_predict: u32,
    pub parallelism: u32,
}

impl From<&InferenceConfig> for GenerationOptions {
    fn from(c: &InferenceConfig) -> Self {
        GenerationOptions {
            model: c.model.clone(),
            prompt_template: c.prompt_template.clone(),
            isolate_prompt_cache: c.isolate_prompt_cache,
            temperature: c.temperature,
            seed: c.seed,
            top_k: c.top_k,
            top_p: c.top_p,
            repeat_penalty: c.repeat_penalty,
            num_ctx: c.num_ctx,
            num_predict: c.num_predict,
            parallelism: c.parallelism,
        }
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct InferenceResponse {
    /// Raw response text, before any parsing.
    pub content: String,
    pub prompt_tokens: u64,
    pub output_tokens: u64,
    pub duration_ms: u64,
    /// Number of infrastructure retries of this exact request.
    #[serde(default)]
    pub retries: u32,
}

/// Identity of the system that produced a response. Fields that cannot be
/// determined are reported as `unknown` rather than omitted.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct BackendFingerprint {
    pub backend: String,
    pub model: String,
    pub digest: String,
    pub weights_digest: String,
    pub quantization: String,
    pub runtime_version: String,
    pub template_digest: String,
    pub os: String,
    pub architecture: String,
    pub hardware: String,
    /// Observed at lock time only, and therefore not part of `hash`.
    pub execution_backend: String,
}

pub const UNKNOWN: &str = "unknown";

impl BackendFingerprint {
    pub fn hash(&self) -> String {
        let mut stable = self.clone();
        stable.execution_backend = String::new();
        crate::hashing::digest_json(&stable)
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum CompilationResponse {
    Success { code: String },
    Error { diagnostics: Vec<InferenceDiagnostic> },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct InferenceDiagnostic {
    pub code: String,
    pub message: String,
}

/// JSON Schema the backend must constrain its output to.
pub fn output_schema() -> serde_json::Value {
    serde_json::json!({ "anyOf": [
        {
            "type": "object",
            "properties": { "status": { "type": "string", "enum": ["success"] }, "code": { "type": "string" } },
            "required": ["status", "code"]
        },
        {
            "type": "object",
            "properties": {
                "status": { "type": "string", "enum": ["error"] },
                "diagnostics": { "type": "array", "items": {
                    "type": "object",
                    "properties": { "code": { "type": "string" }, "message": { "type": "string" } },
                    "required": ["code", "message"]
                } }
            },
            "required": ["status", "diagnostics"]
        }
    ] })
}

/// Parse a raw response independently of any backend-side constraint.
pub fn parse_response(content: &str) -> Result<CompilationResponse, InferenceError> {
    serde_json::from_str(content.trim()).map_err(|e| InferenceError::InvalidResponse(e.to_string()))
}

#[derive(Debug, Clone, thiserror::Error)]
pub enum InferenceError {
    #[error("Inference backend is not reachable at {url}: {reason}")]
    Unavailable { url: String, reason: String },
    #[error("Model `{0}` is not available in the inference backend.")]
    ModelMissing(String),
    #[error("Output was truncated after {0} tokens.")]
    Truncated(u64),
    #[error("Prompt does not fit the context window: {0}")]
    ContextOverflow(String),
    #[error("Model response is not a valid compilation result: {0}")]
    InvalidResponse(String),
    #[error("Inference timed out after {0} seconds.")]
    Timeout(u64),
    #[error("Inference backend returned HTTP {status}: {message}")]
    Http { status: u16, message: String },
    #[error("No recorded response for request {0}.")]
    NotRecorded(String),
}

impl InferenceError {
    /// Only failures of the transport may be retried, and only verbatim.
    pub fn is_transient(&self) -> bool {
        matches!(self, InferenceError::Unavailable { .. } | InferenceError::Http { status: 500..=599, .. })
    }
    pub fn to_diagnostic(&self) -> Diagnostic {
        let (code, help) = match self {
            InferenceError::Unavailable { .. } => (
                "LLMC401",
                "Start Ollama with `ollama serve`, or check `inference.base_url` (and the CLOUDFLARE_* variables for Workers AI).",
            ),
            InferenceError::ModelMissing(_) => {
                ("LLMC402", "Pull the model with `ollama pull <model>`, or change `inference.model` to one the backend offers.")
            }
            InferenceError::Truncated(_) => ("LLMC403", "Split the module, or raise `inference.num_predict`."),
            InferenceError::ContextOverflow(_) => {
                ("LLMC404", "Split the module, reduce its imports, or raise `inference.num_ctx`.")
            }
            InferenceError::InvalidResponse(_) => ("LLMC405", "The response is kept in .llmc/logs/rejected for inspection."),
            InferenceError::Timeout(_) => ("LLMC406", "Raise `inference.timeout_secs`."),
            InferenceError::Http { .. } => ("LLMC407", "Check the backend's log."),
            InferenceError::NotRecorded(_) => {
                ("LLMC408", "The inputs changed since the recording was made. Compile with a live backend.")
            }
        };
        Diagnostic::error(code, "inference", self.to_string()).help(help)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_both_response_shapes_and_rejects_others() {
        assert_eq!(
            parse_response(r#"{"status":"success","code":"x"}"#).unwrap(),
            CompilationResponse::Success { code: "x".into() }
        );
        assert!(matches!(
            parse_response(r#"{"status":"error","diagnostics":[{"code":"AMBIGUOUS_SPEC","message":"m"}]}"#).unwrap(),
            CompilationResponse::Error { diagnostics } if diagnostics.len() == 1
        ));
        for bad in ["", "code", r#"{"status":"success"}"#, r#"{"status":"maybe","code":"x"}"#] {
            assert!(parse_response(bad).is_err());
        }
    }
}
