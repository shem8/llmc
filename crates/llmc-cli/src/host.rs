//! Compiler-owned application host and target tool invocation.

use llmc_core::config::{Project, is_contained};
use llmc_core::diagnostics::{CompileError, Diagnostic, Result};
use llmc_core::graph::DependencyGraph;
use llmc_core::spec::{ExportKind, ModuleKind};
use llmc_core::target::Toolchain;
use std::path::Path;
use std::process::Command;

pub struct Host {
    toolchain: Toolchain,
    project: Project,
    /// A command-line program rather than a web application.
    node: bool,
}

impl Host {
    /// Write entry point and tool configuration below `.llmc/host`.
    pub fn prepare(project: &Project, graph: &DependencyGraph) -> Result<Host> {
        let toolchain = Toolchain::new(project.toolchain_dir());
        toolchain.ensure_ready()?;
        link_node_modules(project)?;

        let node = project.config.target.is_node();
        let apps: Vec<_> = graph.specs().filter(|s| s.kind() == ModuleKind::App).collect();
        let wanted =
            |k: ExportKind| if node { k == ExportKind::Function } else { matches!(k, ExportKind::Component | ExportKind::Any) };
        let component = match apps[..] {
            [app] => app.metadata.exports.iter().find(|e| wanted(e.kind)).map(|e| (app, e.name.clone())),
            _ => None,
        };
        let Some((app, component)) = component else {
            let what = if node { "the `main` function" } else { "a component" };
            return Err(Diagnostic::error(
                "LLMC505",
                "application build",
                format!("A build needs exactly one `app` module exporting {what}; found {}.", apps.len()),
            )
            .into());
        };
        let generated = &project.config.project.generated_dir;
        let output = app.output();
        let vars = [
            ("{{title}}", escape_html(&project.config.project.name)),
            ("{{component}}", component),
            ("{{command}}", escape_html(&project.config.project.command())),
            (
                "{{specifier}}",
                format!(
                    "../../{generated}/{}",
                    output.strip_suffix(".tsx").or_else(|| output.strip_suffix(".ts")).unwrap_or(output)
                ),
            ),
            ("{{generated_dir}}", generated.clone()),
        ];
        let dir = project.state_dir().join("host");
        std::fs::create_dir_all(&dir).map_err(CompileError::io("cannot create host directory"))?;
        let (folder, names): (&str, &[&str]) = if node {
            (
                "templates/node",
                &["index.html", "main.ts", "cli.ts", "vite.config.mjs", "vite.cli.config.mjs", "vitest.config.mjs"],
            )
        } else {
            ("templates", &["index.html", "main.tsx", "vite.config.mjs", "vitest.config.mjs", "playwright.config.mjs"])
        };
        for name in names {
            let template = toolchain.dir().join(folder).join(name);
            let mut text =
                std::fs::read_to_string(&template).map_err(CompileError::io(format!("cannot read template {name}")))?;
            for (key, value) in &vars {
                text = text.replace(key, value);
            }
            write_if_changed(&dir.join(name), &text)?;
        }
        Ok(Host { toolchain, project: project.clone(), node })
    }

    fn config(&self, name: &str) -> std::path::PathBuf {
        self.project.state_dir().join("host").join(name)
    }

    fn tool(&self, entry: &str, args: &[&str], config: &str) -> Command {
        let mut c = self.toolchain.node(&format!("node_modules/{entry}"));
        c.args(args).arg("--config").arg(self.config(config)).current_dir(&self.project.root);
        if let Some(base) = std::env::var_os("LLMC_BASE") {
            c.env("LLMC_BASE", base);
        }
        c
    }
    /// The builds that produce `dist`: the web application, or for a
    /// command-line program its terminal page and then `dist/cli.mjs`.
    pub fn vite_builds(&self) -> Vec<Command> {
        let mut builds = vec![self.tool("vite/bin/vite.js", &["build"], "vite.config.mjs")];
        if self.node {
            builds.push(self.tool("vite/bin/vite.js", &["build"], "vite.cli.config.mjs"));
        }
        builds
    }
    pub fn vite_dev(&self, port: u16) -> Command {
        let mut c = self.tool("vite/bin/vite.js", &[], "vite.config.mjs");
        c.args(["--host", "127.0.0.1", "--port", &port.to_string(), "--strictPort"]);
        c
    }
    pub fn vitest(&self) -> Command {
        self.tool("vitest/vitest.mjs", &["run"], "vitest.config.mjs")
    }
    pub fn playwright(&self) -> Command {
        self.tool("@playwright/test/cli.js", &["test"], "playwright.config.mjs")
    }
}

/// Generated code resolves packages from `<project>/node_modules`, which is a
/// link to the pinned toolchain. An existing real directory is left alone.
pub fn link_node_modules(project: &Project) -> Result<()> {
    let link = project.root.join("node_modules");
    if link.exists() {
        return Ok(());
    }
    if link.is_symlink() {
        std::fs::remove_file(&link).map_err(CompileError::io("cannot replace dangling node_modules link"))?;
    }
    let target = Path::new(&project.config.target.toolchain).join("node_modules");
    #[cfg(unix)]
    let result = std::os::unix::fs::symlink(&target, &link);
    #[cfg(windows)]
    let result = std::os::windows::fs::symlink_dir(&target, &link);
    result.map_err(CompileError::io("cannot link node_modules"))
}

/// Run a target tool, inheriting the terminal.
pub fn run(mut command: Command, name: &str) -> Result<()> {
    let status = command.status().map_err(CompileError::io(format!("cannot run {name}")))?;
    if status.success() {
        return Ok(());
    }
    Err(Diagnostic::error("LLMC505", "target tooling", format!("{name} failed ({status}).")).into())
}

fn write_if_changed(path: &Path, text: &str) -> Result<()> {
    if std::fs::read_to_string(path).is_ok_and(|old| old == text) {
        return Ok(());
    }
    std::fs::write(path, text).map_err(CompileError::io(format!("cannot write {}", path.display())))
}

fn escape_html(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
}

/// Remove a derived directory after checking that it is inside the project.
pub fn remove_derived(project: &Project, relative: &str) -> Result<bool> {
    let path = project.root.join(relative);
    if !is_contained(Path::new(relative)) || path.is_symlink() {
        return Err(Diagnostic::error("LLMC007", "clean", format!("Refusing to remove {}.", path.display())).into());
    }
    match std::fs::remove_dir_all(&path) {
        Ok(()) => Ok(true),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(false),
        Err(e) => Err(CompileError::Io { context: format!("cannot remove {relative}"), source: e }),
    }
}
