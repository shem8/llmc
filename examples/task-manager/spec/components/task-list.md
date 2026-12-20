# Task List

Display tasks in the given order, styled with @styles/task-list. It receives the tasks, a
list of @models/task values, and onToggle and onDelete, which take a task ID.
- Render an unordered list with the aria-label "Tasks".
- Render one list item per task, keyed by the task ID, containing a @components/task-card.
- Pass onToggle and onDelete to every TaskCard.
