---
id: functions/create-task
type: function
output: functions/createTask.ts
imports:
  - models/task
exports:
  - name: createTask
    kind: function
    signature: "(id: string, title: string, description: string, createdAt: string) => Task"
---

# Create Task

Return a new pending task.
- Use the given id and createdAt unchanged.
- Remove leading and trailing whitespace from the title and the description.
- The status is pending and completedAt is null.
- The function must be pure.
