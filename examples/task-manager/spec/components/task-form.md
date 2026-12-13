---
id: components/task-form
type: component
output: components/TaskForm.tsx
imports:
  - functions/validate-task
  - components/input
  - components/button
  - styles/task-form
exports:
  - name: TaskForm
    kind: component
    props:
      onAdd: '(title: string, description: string) => void'
---

# Task Form

A form for creating a task.

## Layout
- A form element with the form class and the aria-label "Add task".
- An Input labelled "Title" with id "task-title" and type "text".
- An Input labelled "Description" with id "task-description", type "text" and no error.
- A primary submit Button with the text "Add task".

## Behavior
- The component keeps the title, the description and the current title error in state.
  All start empty; the error starts as null.
- Disable native browser validation with the noValidate attribute.
- On submit, prevent the default action and validate the title with the imported
  validateTask function.
- If validation returns a message, show it as the error of the title input and do not
  call onAdd.
- If the title is valid, call onAdd with the title and the description, then clear both
  inputs and the error.
- Changing the title clears the error.
