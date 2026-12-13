---
id: tests/filter-tasks
type: test
output: tests/filterTasks.test.ts
imports:
  - models/task
  - functions/filter-tasks
exports: []
---

# Filter Tasks Tests

Use a list with one pending task followed by one completed task. Verify:
- The filter "all" returns both tasks in order.
- The filter "pending" returns only the pending task.
- The filter "completed" returns only the completed task.
- The result is a new array and the input remains unchanged.
