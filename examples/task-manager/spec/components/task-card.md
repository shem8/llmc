# Task Card

Display an individual task. It receives a
@models/task, and reports by task ID when the task is toggled or deleted.

## Layout
- The root is an article element.
- Completion checkbox on the left.
- Title and description in the center, inside one element.
- The title is a level-three heading. The description is a paragraph.
- Omit the description paragraph if the description is empty.
- Delete button on the right, with the visible text "Delete".

## Behavior
- Checkbox reflects task completion status.
- Changing the checkbox reports the task ID as toggled.
- Clicking delete reports the task ID as deleted.
- The title heading of a completed task is shown as completed.
- Do not mutate the task or maintain application state.

## Accessibility
- The checkbox has the aria-label "Mark TITLE as completed", where TITLE is the task title.
- The delete button has the aria-label "Delete TITLE", where TITLE is the task title.
