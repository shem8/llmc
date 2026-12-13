//! Ollama native HTTP API. Nothing Ollama-specific leaves this file.

use super::*;
use crate::config::InferenceConfig;
use crate::hashing::digest;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::time::{Duration, Instant};

pub struct OllamaBackend {
    config: InferenceConfig,
    client: reqwest::Client,
}

#[derive(Debug, Serialize)]
struct GenerateRequest<'a> {
    model: &'a str,
    prompt: &'a str,
    #[serde(skip_serializing_if = "Option::is_none")]
    system: Option<&'a str>,
    stream: bool,
    raw: bool,
    /// Fail instead of silently dropping the start of the prompt.
    truncate: bool,
    /// Fail instead of sliding the window while generating.
    shift: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    format: Option<&'a Value>,
    options: OllamaOptions,
}

#[derive(Debug, Serialize)]
struct OllamaOptions {
    temperature: f64,
    seed: u64,
    top_k: u32,
    top_p: f64,
    repeat_penalty: f64,
    num_ctx: u32,
    num_predict: u32,
}

#[derive(Debug, Deserialize)]
struct GenerateResponse {
    #[serde(default)]
    response: String,
    #[serde(default)]
    done_reason: String,
    #[serde(default)]
    prompt_eval_count: u64,
    #[serde(default)]
    eval_count: u64,
}

impl OllamaBackend {
    pub fn new(config: InferenceConfig) -> Self {
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(config.timeout_secs))
            .connect_timeout(Duration::from_secs(5))
            .no_proxy()
            .build()
            .expect("static HTTP client configuration");
        OllamaBackend { config, client }
    }

    fn url(&self, path: &str) -> String {
        format!("{}{path}", self.config.base_url.trim_end_matches('/'))
    }

    async fn send(&self, request: reqwest::RequestBuilder) -> Result<Value, InferenceError> {
        let response = request.send().await.map_err(|e| self.transport(e))?;
        let status = response.status();
        let body = response.text().await.map_err(|e| self.transport(e))?;
        let value: Value = serde_json::from_str(&body).unwrap_or(Value::Null);
        if status.is_success() {
            return Ok(value);
        }
        let message = value["error"].as_str().unwrap_or(&body).to_string();
        let lower = message.to_lowercase();
        Err(if status.as_u16() == 404 {
            InferenceError::ModelMissing(self.config.model.clone())
        } else if lower.contains("context") && (lower.contains("length") || lower.contains("exceed")) {
            InferenceError::ContextOverflow(message)
        } else {
            InferenceError::Http { status: status.as_u16(), message }
        })
    }

    fn transport(&self, e: reqwest::Error) -> InferenceError {
        if e.is_timeout() && !e.is_connect() {
            InferenceError::Timeout(self.config.timeout_secs)
        } else {
            InferenceError::Unavailable { url: self.config.base_url.clone(), reason: e.without_url().to_string() }
        }
    }

    async fn post(
        &self,
        options: &GenerationOptions,
        prompt: &str,
        system: Option<&str>,
        raw: bool,
        format: Option<&Value>,
        num_predict: u32,
    ) -> Result<GenerateResponse, InferenceError> {
        let body = GenerateRequest {
            model: &options.model,
            prompt,
            system,
            stream: false,
            raw,
            truncate: false,
            shift: false,
            format,
            options: OllamaOptions {
                temperature: options.temperature,
                seed: options.seed,
                top_k: options.top_k,
                top_p: options.top_p,
                repeat_penalty: options.repeat_penalty,
                num_ctx: options.num_ctx,
                num_predict,
            },
        };
        let value = self.send(self.client.post(self.url("/api/generate")).json(&body)).await?;
        serde_json::from_value(value).map_err(|e| InferenceError::InvalidResponse(e.to_string()))
    }

    async fn attempt(&self, request: &InferenceRequest) -> Result<InferenceResponse, InferenceError> {
        let o = &request.options;
        if o.isolate_prompt_cache {
            // With one slot, an unrelated one-token request replaces the cached
            // prefix, so every compilation evaluates its full prompt.
            self.post(o, "\n", None, true, None, 1).await?;
        }
        let started = Instant::now();
        let r = if o.prompt_template == "chatml" {
            self.post(o, &request.prompt.render_chatml(), None, true, Some(&request.output_schema), o.num_predict).await?
        } else {
            self.post(o, &request.prompt.user, Some(&request.prompt.system), false, Some(&request.output_schema), o.num_predict)
                .await?
        };
        if r.done_reason == "length" {
            return Err(InferenceError::Truncated(r.eval_count));
        }
        if r.prompt_eval_count + r.eval_count >= u64::from(o.num_ctx) {
            return Err(InferenceError::ContextOverflow(format!(
                "{} prompt + {} output tokens fill the {} token window",
                r.prompt_eval_count, r.eval_count, o.num_ctx
            )));
        }
        Ok(InferenceResponse {
            content: r.response,
            prompt_tokens: r.prompt_eval_count,
            output_tokens: r.eval_count,
            duration_ms: started.elapsed().as_millis() as u64,
            retries: 0,
        })
    }

    /// Unload the model, so the next request starts from a cold runtime.
    pub async fn unload(&self) -> Result<(), InferenceError> {
        self.send(self.client.post(self.url("/api/generate")).json(&json!({ "model": self.config.model, "keep_alive": 0 })))
            .await?;
        Ok(())
    }
}

#[async_trait::async_trait]
impl InferenceBackend for OllamaBackend {
    async fn generate(&self, request: &InferenceRequest) -> Result<InferenceResponse, InferenceError> {
        let mut retries = 0;
        loop {
            match self.attempt(request).await {
                Ok(r) => return Ok(InferenceResponse { retries, ..r }),
                Err(e) if e.is_transient() && retries < self.config.max_retries => {
                    retries += 1;
                    tracing::warn!("retrying identical request ({retries}/{}): {e}", self.config.max_retries);
                    tokio::time::sleep(Duration::from_secs(u64::from(retries))).await;
                }
                Err(e) => return Err(e),
            }
        }
    }

    async fn fingerprint(&self) -> Result<BackendFingerprint, InferenceError> {
        let version = self.send(self.client.get(self.url("/api/version"))).await?;
        let show = self.send(self.client.post(self.url("/api/show")).json(&json!({ "model": self.config.model }))).await?;
        let tags = self.send(self.client.get(self.url("/api/tags"))).await?;
        let loaded = self.send(self.client.get(self.url("/api/ps"))).await?;

        let named = |list: &Value| -> Option<Value> {
            let want =
                if self.config.model.contains(':') { self.config.model.clone() } else { format!("{}:latest", self.config.model) };
            list["models"].as_array()?.iter().find(|m| m["name"] == want.as_str()).cloned()
        };
        let text = |v: &Value| v.as_str().filter(|s| !s.is_empty()).unwrap_or(UNKNOWN).to_string();
        let tag = named(&tags).unwrap_or(Value::Null);
        let weights = show["modelfile"].as_str().and_then(|m| {
            m.lines().find_map(|l| l.strip_prefix("FROM ")?.rsplit_once("sha256-").map(|(_, d)| format!("sha256:{}", d.trim())))
        });
        let execution = named(&loaded).and_then(|m| {
            let (size, vram) = (m["size"].as_f64()?, m["size_vram"].as_f64()?);
            (size > 0.0).then(|| format!("{}% GPU", (vram / size * 100.0).round()))
        });
        let template = if self.config.prompt_template == "chatml" {
            digest(crate::prompt::CHATML_TEMPLATE)
        } else {
            digest(format!("{}\0{}\0{}", text(&show["template"]), text(&show["system"]), text(&show["parameters"])))
        };
        Ok(BackendFingerprint {
            backend: "ollama".into(),
            model: self.config.model.clone(),
            digest: tag["digest"].as_str().map_or(UNKNOWN.into(), |d| format!("sha256:{}", d.trim_start_matches("sha256:"))),
            weights_digest: weights.unwrap_or(UNKNOWN.into()),
            quantization: text(&show["details"]["quantization_level"]),
            runtime_version: text(&version["version"]),
            template_digest: template,
            os: std::env::consts::OS.into(),
            architecture: std::env::consts::ARCH.into(),
            hardware: hardware(),
            execution_backend: execution.unwrap_or(UNKNOWN.into()),
        })
    }
}

/// CPU model, the best locally available hardware identity.
fn hardware() -> String {
    let found = if cfg!(target_os = "macos") {
        std::process::Command::new("/usr/sbin/sysctl")
            .args(["-n", "machdep.cpu.brand_string"])
            .output()
            .ok()
            .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
    } else {
        std::fs::read_to_string("/proc/cpuinfo")
            .ok()
            .and_then(|t| t.lines().find(|l| l.starts_with("model name"))?.split_once(": ").map(|(_, v)| v.to_string()))
    };
    found.filter(|s| !s.is_empty()).unwrap_or(UNKNOWN.into())
}
