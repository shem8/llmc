---
id: components/filter-bar
type: component
output: components/FilterBar.tsx
imports:
  - models/task-view
  - components/input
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
- An element with the group class, the role "group" and the aria-label "Filter by status".
  It contains three buttons with the texts "All", "Pending" and "Completed", in this order.
- A button with the sort class that shows "Newest first" when the direction is "newest"
  and "Oldest first" when the direction is "oldest".

## Behavior
- Typing in the search input calls onSearchChange.
- The status buttons call onStatusChange with "all", "pending" and "completed".
- Each status button has the option class. The button of the current status adds the
  active class and has aria-pressed set to true. The others have aria-pressed set to false.
- The sort button calls onDirectionChange with the opposite direction.
