---
id: functions/sort-tasks
type: function
output: functions/sortTasks.ts
imports:
  - models/task
  - models/task-view
exports:
  - name: sortTasks
    kind: function
    signature: "(tasks: Task[], direction: SortDirection) => Task[]"
---

# Sort Tasks

Return a new array of tasks ordered by createdAt.
- "newest" puts the most recent createdAt first.
- "oldest" puts the earliest createdAt first.
- Compare the ISO 8601 strings directly with localeCompare.
- Tasks with equal timestamps keep their relative order.
- Do not mutate the input.
