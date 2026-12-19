---
imports: [models/task, components/task-card, styles/task-list]
---
# Task List

Display tasks in the given order. It receives the tasks, and onToggle and onDelete, which
take a task ID.
- Render an unordered list with the aria-label "Tasks".
- Render one list item per task, keyed by the task ID, containing a TaskCard.
- Pass onToggle and onDelete to every TaskCard.
