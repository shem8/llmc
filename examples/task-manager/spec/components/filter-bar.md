# Filter Bar

Controls that decide which tasks are shown, and in which order, styled with
@styles/filter-bar. It receives the search text, the status filter and the sort direction,
typed as in @models/task-view, each with a function to call when it changes:
onSearchChange, onStatusChange and onDirectionChange.

## Layout
- A wrapper element with the role "search".
- First, directly inside the wrapper, an @components/input labelled "Search tasks" with
  id "task-search", type "search" and no error.
- The buttons of @components/status-filter, with the current status.
- Give the input and the status buttons only the props they take. Neither takes a
  className.
- A sort button that shows "Newest first" when the direction is "newest"
  and "Oldest first" when the direction is "oldest". It is a plain sort button: it is never
  shown as active or as a status option.

## Behavior
- Typing in the search input calls onSearchChange.
- Choosing a status calls onStatusChange.
- The sort button calls onDirectionChange with the opposite direction.
