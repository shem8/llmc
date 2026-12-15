//! Cloudflare Workers AI REST API. Nothing Cloudflare-specific leaves this file.
//!
//! The account comes from `CLOUDFLARE_ACCOUNT_ID` and the credential from
//! `CLOUDFLARE_API_TOKEN`, so neither is ever written to `compiler.toml`.

use super::*;
use crate::config::InferenceConfig;
use crate::hashing::digest;
use serde_json::{Value, json};
use std::time::{Duration, Instant};

pub const ACCOUNT_ENV: &str = "CLOUDFLARE_ACCOUNT_ID";
pub const TOKEN_ENV: &str = "CLOUDFLARE_API_TOKEN";

pub struct WorkersAiBackend {
    config: InferenceConfig,
    client: reqwest::Client,
}

impl WorkersAiBackend {
    pub fn new(config: InferenceConfig) -> Self {
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(config.timeout_secs))
            .connect_timeout(Duration::from_secs(10))
            .build()
            .expect("static HTTP client configuration");
        WorkersAiBackend { config, client }
    }

    fn credentials(&self) -> Result<(String, String), InferenceError> {
        let get = |name: &str| std::env::var(name).ok().filter(|v| !v.trim().is_empty());
        match (get(ACCOUNT_ENV), get(TOKEN_ENV)) {
            (Some(account), Some(token)) => Ok((account.trim().to_string(), token.trim().to_string())),
            _ => Err(InferenceError::Unavailable {
                url: self.config.base_url.clone(),
                reason: format!("set {ACCOUNT_ENV} and {TOKEN_ENV}"),
            }),
        }
    }

    fn url(&self, account: &str) -> String {
        format!("{}/accounts/{account}/ai/run/{}", self.config.base_url.trim_end_matches('/'), self.config.model)
    }

    async fn attempt(&self, request: &InferenceRequest) -> Result<InferenceResponse, InferenceError> {
        let (account, token) = self.credentials()?;
        let o = &request.options;
        // `raw` sends the compiler-owned ChatML rendering unchanged, so the model
        // sees exactly the prompt the fingerprint describes.
        let body = json!({
            "prompt": request.prompt.render_chatml(),
            "raw": true,
            "stream": false,
            "max_tokens": o.num_predict,
            "temperature": o.temperature,
            "seed": o.seed.max(1),
            "top_k": o.top_k.clamp(1, 50),
            "top_p": o.top_p,
            "repetition_penalty": o.repeat_penalty,
            "response_format": { "type": "json_schema", "json_schema": request.output_schema },
        });
        let started = Instant::now();
        let response =
            self.client.post(self.url(&account)).bearer_auth(token).json(&body).send().await.map_err(|e| self.transport(e))?;
        let status = response.status();
        let text = response.text().await.map_err(|e| self.transport(e))?;
        let value: Value = serde_json::from_str(&text).unwrap_or(Value::Null);
        if !status.is_success() || value["success"] == false {
            let message = value["errors"]
                .as_array()
                .and_then(|e| e.first())
                .and_then(|e| e["message"].as_str())
                .unwrap_or(&text)
                .to_string();
            let lower = message.to_lowercase();
            return Err(if lower.contains("no such model") || lower.contains("model not found") {
                InferenceError::ModelMissing(self.config.model.clone())
            } else if lower.contains("context") || lower.contains("too long") || lower.contains("too many tokens") {
                InferenceError::ContextOverflow(message)
            } else {
                InferenceError::Http { status: status.as_u16(), message }
            });
        }
        let result = &value["result"];
        // With a JSON schema the service may return the parsed object instead of text.
        let content = match &result["response"] {
            Value::String(s) => s.clone(),
            Value::Null => return Err(InferenceError::InvalidResponse("no `response` in result".into())),
            other => other.to_string(),
        };
        let prompt_tokens = result["usage"]["prompt_tokens"].as_u64().unwrap_or(0);
        let output_tokens = result["usage"]["completion_tokens"].as_u64().unwrap_or(0);
        if output_tokens >= u64::from(o.num_predict) {
            return Err(InferenceError::Truncated(output_tokens));
        }
        Ok(InferenceResponse {
            content,
            prompt_tokens,
            output_tokens,
            duration_ms: started.elapsed().as_millis() as u64,
            retries: 0,
        })
    }

    fn transport(&self, e: reqwest::Error) -> InferenceError {
        if e.is_timeout() && !e.is_connect() {
            InferenceError::Timeout(self.config.timeout_secs)
        } else {
            InferenceError::Unavailable { url: self.config.base_url.clone(), reason: e.without_url().to_string() }
        }
    }
}

#[async_trait::async_trait]
impl InferenceBackend for WorkersAiBackend {
    async fn generate(&self, request: &InferenceRequest) -> Result<InferenceResponse, InferenceError> {
        let mut retries = 0;
        loop {
            match self.attempt(request).await {
                Ok(r) => return Ok(InferenceResponse { retries, ..r }),
                Err(e)
                    if (e.is_transient() || matches!(e, InferenceError::Http { status: 429, .. }))
                        && retries < self.config.max_retries =>
                {
                    retries += 1;
                    tracing::warn!("retrying identical request ({retries}/{}): {e}", self.config.max_retries);
                    tokio::time::sleep(Duration::from_secs(2 * u64::from(retries))).await;
                }
                Err(e) => return Err(e),
            }
        }
    }

    /// A hosted model publishes no weights digest or hardware, so those are
    /// reported as unknown: sameness here is measured, never assumed.
    async fn fingerprint(&self) -> Result<BackendFingerprint, InferenceError> {
        self.credentials()?;
        Ok(BackendFingerprint {
            backend: "workers-ai".into(),
            model: self.config.model.clone(),
            digest: UNKNOWN.into(),
            weights_digest: UNKNOWN.into(),
            quantization: UNKNOWN.into(),
            runtime_version: UNKNOWN.into(),
            template_digest: digest(crate::prompt::CHATML_TEMPLATE),
            os: UNKNOWN.into(),
            architecture: UNKNOWN.into(),
            hardware: "cloudflare".into(),
            execution_backend: UNKNOWN.into(),
        })
    }
}
