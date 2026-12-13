---
id: components/task-list
type: component
output: components/TaskList.tsx
imports:
  - models/task
  - components/task-card
  - styles/task-list
exports:
  - name: TaskList
    kind: component
    props:
      tasks: 'Task[]'
      onToggle: '(id: string) => void'
      onDelete: '(id: string) => void'
---

# Task List

Display tasks in the given order.
- Render an unordered list with the list class and the aria-label "Tasks".
- Render one list item per task, keyed by the task ID, containing a TaskCard.
- Pass onToggle and onDelete to every TaskCard.
