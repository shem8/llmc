# Task Form

A form for creating a task. It reports each new task, as a title and a description, to
the page that uses it.

## Layout
- A form element with the aria-label "Add task".
- An @components/input labelled "Title" with id "task-title" and type "text".
- An Input labelled "Description" with id "task-description", type "text" and no error.
- A primary submit @components/button with the text "Add task".

## Behavior
- The form remembers the title, the description and the current title error. All start
  empty; the error starts as null.
- The browser's own validation is turned off.
- On submit, prevent the default action and validate the title with
  @functions/validate-task.
- If validation returns a message, show it as the error of the title input and report
  nothing.
- If the title is valid, report the title and the description, then clear both inputs
  and the error.
- Changing the title clears the error.
