//! Invocation of the pinned target toolchain.
//!
//! Only compiler-owned entry points are run, with fixed argument lists and a
//! minimal environment. Nothing generated is ever used as a command.

use crate::diagnostics::{CompileError, Diagnostic, Result};
use crate::hashing::{digest, digest_json};
use serde::{Deserialize, Serialize, de::DeserializeOwned};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

macro_rules! embedded {
    ($($path:literal),* $(,)?) => {
        /// The toolchain files `llmc init` writes into a new project.
        pub const EMBEDDED_TOOLCHAIN: &[(&str, &str)] =
            &[$(($path, include_str!(concat!("../../../../target-toolchains/react/", $path)))),*];
    };
}
embedded!(
    "package.json",
    "pnpm-lock.yaml",
    "tooling/validate.mjs",
    "tooling/extract-interface.mjs",
    "templates/index.html",
    "templates/main.tsx",
    "templates/vite.config.mjs",
    "templates/vitest.config.mjs",
    "templates/playwright.config.mjs",
    "templates/node/index.html",
    "templates/node/main.ts",
    "templates/node/cli.ts",
    "templates/node/vite.config.mjs",
    "templates/node/vite.cli.config.mjs",
    "templates/node/vitest.config.mjs",
);

#[derive(Debug, Clone)]
pub struct Toolchain {
    dir: PathBuf,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ToolchainFingerprint {
    pub node_version: String,
    pub typescript_version: String,
    pub prettier_version: String,
    pub vite_version: String,
    pub dependency_lock_digest: String,
    pub tooling_digest: String,
}

impl Toolchain {
    pub fn new(dir: PathBuf) -> Self {
        Toolchain { dir }
    }
    pub fn dir(&self) -> &Path {
        &self.dir
    }

    /// Fail early, with the fix, when the toolchain is absent or uninstalled.
    pub fn ensure_ready(&self) -> Result<()> {
        let error = |m: String| Diagnostic::error("LLMC504", "target toolchain", m);
        if !self.dir.join("tooling/validate.mjs").is_file() {
            return Err(error(format!("No target toolchain at {}.", self.dir.display()))
                .help("Check `target.toolchain` in compiler.toml.")
                .into());
        }
        if !self.dir.join("node_modules/typescript").exists() {
            return Err(error("The target toolchain is not installed.".into())
                .help(format!("Run `pnpm install --frozen-lockfile` in {}.", self.dir.display()))
                .into());
        }
        Ok(())
    }

    /// A command running one pinned package entry point through Node.
    pub fn node(&self, entry: &str) -> Command {
        let mut c = Command::new("node");
        c.arg(self.dir.join(entry)).env_clear();
        for key in ["PATH", "HOME", "TMPDIR", "SystemRoot", "PLAYWRIGHT_BROWSERS_PATH", "CI"] {
            if let Some(v) = std::env::var_os(key) {
                c.env(key, v);
            }
        }
        c
    }

    /// Run a JSON-in, JSON-out helper from the toolchain's `tooling/`.
    pub fn helper<T: DeserializeOwned>(&self, script: &str, request: &serde_json::Value) -> Result<T> {
        self.ensure_ready()?;
        let fail = |m: String| CompileError::from(Diagnostic::error("LLMC504", "target toolchain", m));
        let mut child = self
            .node(&format!("tooling/{script}"))
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| fail(format!("Cannot run Node.js: {e}")))?;
        let write = child.stdin.take().expect("stdin is piped").write_all(request.to_string().as_bytes());
        let out = child.wait_with_output().map_err(CompileError::io("cannot read helper output"))?;
        if !out.status.success() || write.is_err() {
            return Err(fail(format!("{script} failed: {}", String::from_utf8_lossy(&out.stderr).trim())));
        }
        serde_json::from_slice(&out.stdout).map_err(|e| fail(format!("{script} returned invalid output: {e}")))
    }

    pub fn fingerprint(&self) -> Result<ToolchainFingerprint> {
        self.ensure_ready()?;
        let read = |p: &str| {
            std::fs::read_to_string(self.dir.join(p)).map_err(CompileError::io(format!("cannot read toolchain file {p}")))
        };
        let package: serde_json::Value = serde_json::from_str(&read("package.json")?).unwrap_or_default();
        let version = |n: &str| package["devDependencies"][n].as_str().unwrap_or("unknown").to_string();
        let node = Command::new("node").arg("--version").output().map_err(CompileError::io("cannot run Node.js"))?;
        Ok(ToolchainFingerprint {
            node_version: String::from_utf8_lossy(&node.stdout).trim().to_string(),
            typescript_version: version("typescript"),
            prettier_version: version("prettier"),
            vite_version: version("vite"),
            dependency_lock_digest: digest(read("pnpm-lock.yaml")?),
            tooling_digest: digest_json(&[read("tooling/validate.mjs")?, read("tooling/extract-interface.mjs")?]),
        })
    }
}
