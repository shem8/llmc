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
- The root is an article element with the card class.
- Completion checkbox with the checkbox class on the left.
- Title and description in the center, inside an element with the content class.
- The title is a level-three heading. The description is a paragraph with the description class.
- Omit the description paragraph if the description is empty.
- Delete button with the deleteButton class on the right, with the visible text "Delete".

## Behavior
- Checkbox reflects task completion status.
- Changing the checkbox calls onToggle with the task ID.
- Clicking delete calls onDelete with the task ID.
- The title always has the title class. Completed tasks add the completed class.
- Do not mutate the task or maintain application state.

## Accessibility
- The checkbox has the aria-label "Mark TITLE as completed", where TITLE is the task title.
- The delete button has the aria-label "Delete TITLE", where TITLE is the task title.

## Styling
- Use the imported task-card CSS Module.
- No inline styles or additional dependencies.
