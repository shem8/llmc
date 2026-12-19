---
imports: [models/task, styles/task-card]
---
# Task Card

Display an individual task. It receives the task, and onToggle and onDelete, which take a
task ID.

## Layout
- The root is an article element.
- Completion checkbox on the left.
- Title and description in the center, inside one element.
- The title is a level-three heading. The description is a paragraph.
- Omit the description paragraph if the description is empty.
- Delete button on the right, with the visible text "Delete".

## Behavior
- Checkbox reflects task completion status.
- Changing the checkbox calls onToggle with the task ID.
- Clicking delete calls onDelete with the task ID.
- The title heading of a completed task is shown as completed.
- Do not mutate the task or maintain application state.

## Accessibility
- The checkbox has the aria-label "Mark TITLE as completed", where TITLE is the task title.
- The delete button has the aria-label "Delete TITLE", where TITLE is the task title.
