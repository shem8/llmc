---
imports: [models/task-view, components/input, components/status-filter, styles/filter-bar]
---
# Filter Bar

Controls that decide which tasks are shown, and in which order. It receives the search
text, the status filter and the sort direction, each with a function to call when it
changes: onSearchChange, onStatusChange and onDirectionChange.

## Layout
- A wrapper element with the role "search".
- First, directly inside the wrapper, an Input labelled "Search tasks" with id "task-search", type "search" and no error.
- StatusFilterButtons with the current status.
- A sort button that shows "Newest first" when the direction is "newest"
  and "Oldest first" when the direction is "oldest". It is a plain sort button: it is never
  shown as active or as a status option.

## Behavior
- Typing in the search input calls onSearchChange.
- Choosing a status calls onStatusChange.
- The sort button calls onDirectionChange with the opposite direction.
