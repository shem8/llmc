# Filter Bar

Controls that decide which tasks are shown, and in which order. It receives the search
text, the status filter and the sort direction, typed as in @models/task-view, and
reports changes to each of them.

## Layout
- A wrapper element with the role "search".
- First, directly inside the wrapper, an @components/input labelled "Search tasks" with
  id "task-search", type "search" and no error.
- The buttons of @components/status-filter, with the current status.
- Give the input and the status buttons only what they take. Neither takes a class.
- A sort button that shows "Newest first" when the direction is "newest"
  and "Oldest first" when the direction is "oldest". It is a plain sort button: it is never
  shown as active or as a status option.

## Behavior
- Typing in the search input reports the new search text.
- Choosing a status reports the new status.
- The sort button reports the opposite direction.
