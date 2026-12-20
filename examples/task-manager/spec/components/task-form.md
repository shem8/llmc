# Task Form

A form for creating a task, styled with @styles/task-form. It receives onAdd, which takes
a title and a description.

## Layout
- A form element with the aria-label "Add task".
- An @components/input labelled "Title" with id "task-title" and type "text".
- An Input labelled "Description" with id "task-description", type "text" and no error.
- A primary submit @components/button with the text "Add task".

## Behavior
- The component keeps the title, the description and the current title error in state,
  with useState imported from react.
  All start empty; the error starts as null.
- Disable native browser validation with the noValidate attribute.
- On submit, prevent the default action and validate the title with
  @functions/validate-task.
- If validation returns a message, show it as the error of the title input and do not
  call onAdd.
- If the title is valid, call onAdd with the title and the description, then clear both
  inputs and the error.
- Changing the title clears the error.
