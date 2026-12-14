---
id: components/status-filter
type: component
output: components/StatusFilterButtons.tsx
imports:
  - models/task-view
  - styles/filter-bar
exports:
  - name: StatusFilterButtons
    kind: component
    props:
      status: 'StatusFilter'
      onStatusChange: '(status: StatusFilter) => void'
---

# Status Filter

Choose which tasks are shown by their status.
- A wrapper element with the group class, the role "group" and the aria-label "Filter by status".
- It contains three buttons with the texts "All", "Pending" and "Completed", in this order.
  They call onStatusChange with "all", "pending" and "completed".
- Each button has the option class. The button of the current status adds the active class
  and has aria-pressed set to true. The others have aria-pressed set to false.
