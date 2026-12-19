---
imports: [models/task, components/task-card]
---
# Task Card Tests

Use a pending task with the id "a" and the title "Write tests". Verify:
- The title is shown as a level-three heading.
- The checkbox is not checked for the pending task, and is checked when the task is completed.
- Clicking the checkbox calls onToggle with "a".
- Clicking the delete button calls onDelete with "a".

Find the checkbox and the delete button by role. The checkbox and the button are the only
elements with their roles.
