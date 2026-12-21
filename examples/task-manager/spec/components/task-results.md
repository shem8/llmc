# Task Results

Show the tasks that match the current search and filter. It receives the
matching tasks, the total number of all tasks, and reports by task ID when a task is
toggled or deleted. Each task is a @models/task.
- If the total is zero, show an @components/empty-state with the title "No tasks yet" and the
  message
  "Add your first task to get started."
- If the total is not zero but no tasks match, show an empty state with the title
  "No matching tasks" and the message "Try a different search or filter."
- Otherwise show @components/task-list.

Task results have no styles of their own.
