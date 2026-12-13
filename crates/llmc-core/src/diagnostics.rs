//! Structured diagnostics with stable codes.
//!
//! | Range   | Stage                                  |
//! |---------|----------------------------------------|
//! | LLMC0xx | configuration, metadata and graph      |
//! | LLMC1xx | syntax, language defaults and imports  |
//! | LLMC2xx | public contracts and type checking     |
//! | LLMC3xx | diagnostics reported by the model      |
//! | LLMC4xx | inference infrastructure               |
//! | LLMC5xx | lockfile, cache and target tooling     |

use serde::{Deserialize, Serialize};
use std::fmt;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Severity {
    Error,
    Warning,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Diagnostic {
    pub code: String,
    pub severity: Severity,
    pub stage: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub module: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub spec_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub artifact: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub help: Option<String>,
    /// Source text and byte span; only set when the location is really known.
    #[serde(skip)]
    pub source: Option<(miette::NamedSource<String>, miette::SourceSpan)>,
}

impl PartialEq for Diagnostic {
    fn eq(&self, o: &Self) -> bool {
        self.code == o.code && self.message == o.message && self.module == o.module
    }
}

impl Diagnostic {
    pub fn error(code: &str, stage: &str, message: impl Into<String>) -> Self {
        Diagnostic {
            code: code.into(),
            severity: Severity::Error,
            stage: stage.into(),
            message: message.into(),
            module: None,
            spec_path: None,
            artifact: None,
            help: None,
            source: None,
        }
    }
    pub fn warning(code: &str, stage: &str, message: impl Into<String>) -> Self {
        Diagnostic { severity: Severity::Warning, ..Self::error(code, stage, message) }
    }
    pub fn module(mut self, id: impl fmt::Display) -> Self {
        self.module = Some(id.to_string());
        self
    }
    pub fn spec(mut self, path: impl fmt::Display) -> Self {
        self.spec_path = Some(path.to_string());
        self
    }
    pub fn artifact(mut self, path: impl Into<String>) -> Self {
        self.artifact = Some(path.into());
        self
    }
    pub fn help(mut self, text: impl Into<String>) -> Self {
        self.help = Some(text.into());
        self
    }
    /// Attach a one-based line/column location in a source file.
    pub fn at(mut self, name: &str, text: &str, line: usize, column: usize) -> Self {
        let start: usize = text.split_inclusive('\n').take(line.saturating_sub(1)).map(str::len).sum();
        let offset = (start + column.saturating_sub(1)).min(text.len());
        self.source = Some((miette::NamedSource::new(name, text.to_string()), miette::SourceSpan::new(offset.into(), 0)));
        self
    }
}

impl fmt::Display for Diagnostic {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.message)?;
        let mut line = |label: &str, value: &Option<String>| match value {
            Some(v) => write!(f, "\n{label}: {v}"),
            None => Ok(()),
        };
        line("spec", &self.spec_path)?;
        line("module", &self.module)?;
        line("artifact", &self.artifact)?;
        write!(f, "\nstage: {}", self.stage)
    }
}

impl std::error::Error for Diagnostic {}

impl miette::Diagnostic for Diagnostic {
    fn code<'a>(&'a self) -> Option<Box<dyn fmt::Display + 'a>> {
        let kind = match self.severity {
            Severity::Error => "error",
            Severity::Warning => "warning",
        };
        Some(Box::new(format!("{kind}[{}]", self.code)))
    }
    fn severity(&self) -> Option<miette::Severity> {
        Some(match self.severity {
            Severity::Error => miette::Severity::Error,
            Severity::Warning => miette::Severity::Warning,
        })
    }
    fn help<'a>(&'a self) -> Option<Box<dyn fmt::Display + 'a>> {
        self.help.as_ref().map(|h| Box::new(h) as Box<dyn fmt::Display>)
    }
    fn source_code(&self) -> Option<&dyn miette::SourceCode> {
        self.source.as_ref().map(|(s, _)| s as &dyn miette::SourceCode)
    }
    fn labels(&self) -> Option<Box<dyn Iterator<Item = miette::LabeledSpan> + '_>> {
        let (_, span) = self.source.as_ref()?;
        Some(Box::new(std::iter::once(miette::LabeledSpan::new_with_span(Some("here".into()), *span))))
    }
}

/// Render a diagnostic for a terminal.
pub fn render(d: &Diagnostic, color: bool) -> String {
    let theme = if color { miette::GraphicalTheme::unicode() } else { miette::GraphicalTheme::unicode_nocolor() };
    let mut out = String::new();
    let _ = miette::GraphicalReportHandler::new_themed(theme).with_width(96).render_report(&mut out, d);
    out
}

/// Everything that can stop a compilation.
#[derive(Debug, thiserror::Error)]
pub enum CompileError {
    #[error("compilation failed with {} diagnostic(s)", .0.len())]
    Diagnostics(Vec<Diagnostic>),
    #[error("{context}: {source}")]
    Io { context: String, source: std::io::Error },
}

impl CompileError {
    pub fn io(context: impl Into<String>) -> impl FnOnce(std::io::Error) -> Self {
        let context = context.into();
        move |source| CompileError::Io { context, source }
    }
    pub fn into_diagnostics(self) -> Vec<Diagnostic> {
        match self {
            CompileError::Diagnostics(d) => d,
            e @ CompileError::Io { .. } => vec![Diagnostic::error("LLMC500", "filesystem", e.to_string())],
        }
    }
}

impl From<Diagnostic> for CompileError {
    fn from(d: Diagnostic) -> Self {
        CompileError::Diagnostics(vec![d])
    }
}

impl From<Vec<Diagnostic>> for CompileError {
    fn from(d: Vec<Diagnostic>) -> Self {
        CompileError::Diagnostics(d)
    }
}

pub type Result<T> = std::result::Result<T, CompileError>;
