---
id: functions/toggle-task
type: function
output: functions/toggleTask.ts
imports:
  - models/task
exports:
  - name: toggleTask
    kind: function
    signature: "(task: Task, now: string) => Task"
---

# Toggle Task

Return a copy of the task with the opposite status.
- A pending task becomes completed and completedAt is set to now.
- A completed task becomes pending and completedAt is set to null.
- All other properties stay the same. Do not mutate the input.
