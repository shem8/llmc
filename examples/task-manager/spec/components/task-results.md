---
id: components/task-results
type: component
output: components/TaskResults.tsx
imports:
  - models/task
  - components/task-list
  - components/empty-state
exports:
  - name: TaskResults
    kind: component
    props:
      tasks: 'Task[]'
      total: 'number'
      onToggle: '(id: string) => void'
      onDelete: '(id: string) => void'
---

# Task Results

Show the tasks that match the current search and filter. tasks holds the matching tasks, and
total is the number of all tasks.
- If total is zero, show an empty state with the title "No tasks yet" and the message
  "Add your first task to get started."
- If total is not zero but tasks is empty, show an empty state with the title
  "No matching tasks" and the message "Try a different search or filter."
- Otherwise show the task list.

TaskResults has no styles of its own and passes no class names.
