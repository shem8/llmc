---
id: functions/filter-tasks
type: function
output: functions/filterTasks.ts
imports:
  - models/task
  - models/task-view
exports:
  - name: filterTasks
    kind: function
    signature: "(tasks: Task[], filter: StatusFilter) => Task[]"
---

# Filter Tasks

Return the tasks that match a status filter, in their original order.
- The filter "all" returns every task.
- The filters "pending" and "completed" return the tasks with that status.
- Always return a new array. Do not mutate the input.
