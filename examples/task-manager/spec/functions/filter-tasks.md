---
imports: [models/task, models/task-view]
---
# Filter Tasks

Take a list of tasks and a StatusFilter from the task view model, and return the tasks that
match the filter, in their original order.
- The filter "all" returns every task.
- The filters "pending" and "completed" return the tasks with that status.
- Always return a new array. Do not mutate the input.
