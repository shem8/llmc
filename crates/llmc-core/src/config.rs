//! `compiler.toml` and project paths.

use crate::diagnostics::{CompileError, Diagnostic, Result};
use serde::{Deserialize, Serialize};
use std::path::{Component, Path, PathBuf};

pub const CONFIG_FILE: &str = "compiler.toml";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Config {
    pub project: ProjectConfig,
    #[serde(default)]
    pub target: TargetConfig,
    #[serde(default)]
    pub inference: InferenceConfig,
    #[serde(default)]
    pub compiler: CompilerConfig,
    #[serde(default)]
    pub dependencies: DependencyConfig,
    #[serde(default)]
    pub test_dependencies: DependencyConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ProjectConfig {
    pub name: String,
    #[serde(default = "d_spec")]
    pub spec_dir: String,
    #[serde(default = "d_generated")]
    pub generated_dir: String,
    #[serde(default = "d_cache")]
    pub cache_dir: String,
    /// The name a command-line program is run by. Defaults to the project name,
    /// in lower case with hyphens.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub command: Option<String>,
}

impl ProjectConfig {
    pub fn command(&self) -> String {
        self.command.clone().unwrap_or_else(|| {
            self.name
                .split(|c: char| !c.is_ascii_alphanumeric())
                .filter(|w| !w.is_empty())
                .collect::<Vec<_>>()
                .join("-")
                .to_lowercase()
        })
    }
}

fn d_spec() -> String {
    "spec".into()
}
fn d_generated() -> String {
    "generated".into()
}
fn d_cache() -> String {
    ".llmc/cache".into()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct TargetConfig {
    pub language: String,
    pub framework: String,
    pub strict: bool,
    pub styling: String,
    /// Directory of the pinned target toolchain, relative to the project.
    pub toolchain: String,
}

impl TargetConfig {
    /// Whether the project is a command-line program rather than a web application.
    pub fn is_node(&self) -> bool {
        self.framework == "node"
    }
}

impl Default for TargetConfig {
    fn default() -> Self {
        TargetConfig {
            language: "typescript".into(),
            framework: "react".into(),
            strict: true,
            styling: "css-modules".into(),
            toolchain: "toolchain".into(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct InferenceConfig {
    pub backend: String,
    pub base_url: String,
    pub model: String,
    /// `chatml` renders a compiler-owned template in raw mode; `backend`
    /// delegates to (and fingerprints) the template shipped with the model.
    pub prompt_template: String,
    /// Evict the backend's prompt prefix cache before every request, so a
    /// response cannot depend on which request happened to run before it.
    pub isolate_prompt_cache: bool,
    pub temperature: f64,
    pub seed: u64,
    pub top_k: u32,
    pub top_p: f64,
    pub repeat_penalty: f64,
    pub num_ctx: u32,
    pub num_predict: u32,
    pub parallelism: u32,
    pub timeout_secs: u64,
    pub max_retries: u32,
}

impl Default for InferenceConfig {
    fn default() -> Self {
        InferenceConfig {
            backend: "ollama".into(),
            base_url: "http://localhost:11434".into(),
            model: "qwen2.5-coder:7b".into(),
            prompt_template: "chatml".into(),
            isolate_prompt_cache: true,
            temperature: 0.0,
            seed: 42,
            top_k: 1,
            top_p: 1.0,
            repeat_penalty: 1.0,
            num_ctx: 8192,
            num_predict: 4096,
            parallelism: 1,
            timeout_secs: 900,
            max_retries: 2,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct CompilerConfig {
    pub ambiguity_policy: String,
    pub allow_cycles: bool,
    pub incremental: bool,
}

impl Default for CompilerConfig {
    fn default() -> Self {
        CompilerConfig { ambiguity_policy: "error".into(), allow_cycles: false, incremental: true }
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct DependencyConfig {
    pub allowed: Vec<String>,
}

impl Config {
    pub fn parse(name: &str, text: &str) -> Result<Config> {
        let config: Config = toml::from_str(text).map_err(|e| {
            let d = Diagnostic::error("LLMC001", "configuration", format!("Invalid configuration: {}", e.message()));
            match e.span() {
                Some(span) => {
                    let before = &text[..span.start.min(text.len())];
                    let line = before.matches('\n').count() + 1;
                    let col = before.len() - before.rfind('\n').map_or(0, |i| i + 1) + 1;
                    d.at(name, text, line, col)
                }
                None => d,
            }
        })?;
        config.validate()?;
        Ok(config)
    }

    fn validate(&self) -> Result<()> {
        let mut out = Vec::new();
        let mut bad = |m: String| out.push(Diagnostic::error("LLMC001", "configuration", m).spec(CONFIG_FILE));
        for (key, value) in [
            ("project.spec_dir", &self.project.spec_dir),
            ("project.generated_dir", &self.project.generated_dir),
            ("project.cache_dir", &self.project.cache_dir),
        ] {
            if !is_contained(Path::new(value)) {
                bad(format!("`{key}` must be a relative path inside the project, got `{value}`."));
            }
        }
        // A command-line program has no stylesheets.
        let styling = if self.target.framework == "node" { "none" } else { "css-modules" };
        for (key, value, only) in [
            ("target.language", &self.target.language, "typescript"),
            ("target.styling", &self.target.styling, styling),
            ("compiler.ambiguity_policy", &self.compiler.ambiguity_policy, "error"),
        ] {
            if value != only {
                bad(format!("`{key} = \"{value}\"` is not supported; the only supported value is \"{only}\"."));
            }
        }
        if !["react", "node"].contains(&self.target.framework.as_str()) {
            bad(format!(
                "`target.framework = \"{}\"` is not supported; use \"react\" for a web application or \"node\" for a command-line program.",
                self.target.framework
            ));
        }
        if !self.target.strict {
            bad("`target.strict = false` is not supported; strict TypeScript is a language default.".into());
        }
        if self.compiler.allow_cycles {
            bad("`compiler.allow_cycles = true` is not supported.".into());
        }
        if self.inference.parallelism != 1 {
            bad("`inference.parallelism` must be 1 until concurrent inference is validated.".into());
        }
        if !["chatml", "backend"].contains(&self.inference.prompt_template.as_str()) {
            bad(format!(
                "Unknown `inference.prompt_template = \"{}\"`; use \"chatml\" or \"backend\".",
                self.inference.prompt_template
            ));
        }
        if !["ollama", "workers-ai"].contains(&self.inference.backend.as_str()) {
            bad(format!("Unknown `inference.backend = \"{}\"`; use \"ollama\" or \"workers-ai\".", self.inference.backend));
        }
        if self.inference.backend == "workers-ai" && self.inference.prompt_template != "chatml" {
            bad("`inference.backend = \"workers-ai\"` needs `prompt_template = \"chatml\"`.".into());
        }
        if out.is_empty() { Ok(()) } else { Err(out.into()) }
    }
}

/// True when `path` is relative, non-empty and cannot climb out of its root.
pub fn is_contained(path: &Path) -> bool {
    path.components().next().is_some() && path.components().all(|c| matches!(c, Component::Normal(_)))
}

/// A loaded project: its configuration and where everything lives.
#[derive(Debug, Clone)]
pub struct Project {
    pub root: PathBuf,
    pub config: Config,
}

impl Project {
    pub fn load(root: &Path) -> Result<Project> {
        let root = root.canonicalize().map_err(CompileError::io(format!("cannot open {}", root.display())))?;
        let path = root.join(CONFIG_FILE);
        let text = std::fs::read_to_string(&path).map_err(|_| {
            Diagnostic::error("LLMC001", "configuration", format!("No {CONFIG_FILE} in {}.", root.display()))
                .help("Run `llmc init --target react`, or pass --project <dir>.")
        })?;
        Ok(Project { config: Config::parse(CONFIG_FILE, &text)?, root })
    }
    pub fn spec_dir(&self) -> PathBuf {
        self.root.join(&self.config.project.spec_dir)
    }
    pub fn generated_dir(&self) -> PathBuf {
        self.root.join(&self.config.project.generated_dir)
    }
    pub fn cache_dir(&self) -> PathBuf {
        self.root.join(&self.config.project.cache_dir)
    }
    pub fn state_dir(&self) -> PathBuf {
        self.root.join(".llmc")
    }
    pub fn toolchain_dir(&self) -> PathBuf {
        self.root.join(&self.config.target.toolchain)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn minimal_config_uses_defaults() {
        let c = Config::parse("compiler.toml", "[project]\nname = \"x\"\n").unwrap();
        assert_eq!(c.project.spec_dir, "spec");
        assert_eq!(c.inference.seed, 42);
    }

    #[test]
    fn rejects_escaping_directories_and_unknown_keys() {
        assert!(Config::parse("c", "[project]\nname='x'\ngenerated_dir='../out'\n").is_err());
        assert!(Config::parse("c", "[project]\nname='x'\ncache_dir='/tmp/x'\n").is_err());
        assert!(Config::parse("c", "[project]\nname='x'\ntypo=1\n").is_err());
        assert!(Config::parse("c", "[project]\nname='x'\n[inference]\nparallelism=4\n").is_err());
    }
}
