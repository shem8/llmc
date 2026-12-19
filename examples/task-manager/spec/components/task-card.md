---
id: components/task-card
type: component
output: components/TaskCard.tsx
imports:
  - models/task
  - styles/task-card
exports:
  - name: TaskCard
    kind: component
    props:
      task: 'Task'
      onToggle: '(id: string) => void'
      onDelete: '(id: string) => void'
---

# Task Card

Display an individual task.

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
