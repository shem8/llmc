use crate::spec::ModuleId;
use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum PlanAction {
    /// A validated artifact for exactly these inputs exists.
    Reuse,
    /// Inputs are known and no artifact exists for them.
    Recompile,
    /// Inputs depend on an interface that is inferred by a recompilation.
    Pending,
}

#[derive(Debug, Clone, Serialize)]
pub struct PlanEntry {
    pub module: ModuleId,
    pub action: PlanAction,
    pub reason: String,
}
