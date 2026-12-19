---
imports: [models/task-view, styles/filter-bar]
exports: [StatusFilterButtons]
---
# Status Filter

Choose which tasks are shown by their status. It receives the current status and
onStatusChange.
- The buttons sit in a group of their own, not in the whole bar: a wrapper element with the
  role "group" and the aria-label "Filter by status".
- It contains three buttons with the texts "All", "Pending" and "Completed", in this order.
  They call onStatusChange with "all", "pending" and "completed".
- The button of the current status is shown as active and has aria-pressed set to true.
  The others have aria-pressed set to false.
