---
id: functions/calculate-progress
type: function
output: functions/calculateProgress.ts
imports:
  - models/task
exports:
  - name: calculateProgress
    kind: function
    signature: "(tasks: Task[]) => number"
---

# Calculate Task Completion Progress

Return the percentage of tasks whose status is completed.
- Return zero if the list is empty.
- Divide completed tasks by total tasks and multiply by 100.
- Round to the nearest integer.
- Return a value between 0 and 100.
- Do not mutate the input. The function must be pure.
