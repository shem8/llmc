---
id: functions/calculate-statistics
type: function
output: functions/calculateStatistics.ts
imports:
  - models/task
  - models/statistics
  - functions/calculate-progress
exports:
  - name: calculateStatistics
    kind: function
    signature: "(tasks: Task[]) => Statistics"
---

# Calculate Statistics

Summarize a list of tasks.
- total is the number of tasks.
- completed is the number of tasks whose status is completed.
- pending is the number of tasks whose status is pending.
- completionPercentage is the result of the imported calculateProgress function.
- The function must be pure.
