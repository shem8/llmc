---
id: functions/parse-tasks
type: function
output: functions/parseTasks.ts
imports:
  - models/task
exports:
  - name: parseTasks
    kind: function
    signature: "(stored: string | null) => Task[]"
---

# Parse Stored Tasks

Read tasks that were saved as JSON text. The text may be missing, damaged or edited by hand.
- Return the parsed array if the text is JSON for an array in which every element is a task.
- In every other case, including null and invalid JSON, return an empty array.
- Use the array method every for this check and never filter out individual elements.
- Do not throw and do not log anything.

An element is a task only if all of these conditions hold:
- It is an object and not null.
- id, title, description and createdAt are strings.
- status is "pending" or "completed".
- completedAt is a string or null.
