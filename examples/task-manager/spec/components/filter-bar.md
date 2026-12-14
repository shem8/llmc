---
id: components/filter-bar
type: component
output: components/FilterBar.tsx
imports:
  - models/task-view
  - components/input
  - components/status-filter
  - styles/filter-bar
exports:
  - name: FilterBar
    kind: component
    props:
      search: 'string'
      onSearchChange: '(search: string) => void'
      status: 'StatusFilter'
      onStatusChange: '(status: StatusFilter) => void'
      direction: 'SortDirection'
      onDirectionChange: '(direction: SortDirection) => void'
---

# Filter Bar

Controls that decide which tasks are shown, and in which order.

## Layout
- A wrapper element with the bar class and the role "search".
- An Input labelled "Search tasks" with id "task-search", type "search" and no error.
- StatusFilterButtons with the current status.
- A button with the sort class that shows "Newest first" when the direction is "newest"
  and "Oldest first" when the direction is "oldest".

## Behavior
- Typing in the search input calls onSearchChange.
- Choosing a status calls onStatusChange.
- The sort button calls onDirectionChange with the opposite direction.
