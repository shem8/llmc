---
imports: [models/task, components/task-list, components/empty-state]
---
# Task Results

Show the tasks that match the current search and filter. It receives tasks, the
matching tasks, total, the number of all tasks, and onToggle and onDelete, which take a
task ID.
- If total is zero, show an empty state with the title "No tasks yet" and the message
  "Add your first task to get started."
- If total is not zero but tasks is empty, show an empty state with the title
  "No matching tasks" and the message "Try a different search or filter."
- Otherwise show the task list.

TaskResults has no styles of its own.
