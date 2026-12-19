---
id: pages/dashboard
type: page
output: pages/Dashboard.tsx
imports:
  - state/task-store
  - models/task-view
  - components/dashboard-header
  - components/task-form
  - components/filter-bar
  - components/task-results
  - functions/calculate-statistics
  - functions/filter-tasks
  - functions/search-tasks
  - functions/sort-tasks
  - styles/dashboard
exports:
  - name: Dashboard
    kind: component
    props: {}
---

# Dashboard Page

Display and manage the user's tasks.

## Layout
- A main element.
- Dashboard header with the statistics of all tasks.
- Task creation form.
- Filter bar with the search text, the status filter and the sort direction.
- Task results with the matching tasks and the total number of tasks.

## Behavior
- Read tasks and operations from the imported store with the useTasks hook. The
  application already renders TaskProvider, so this page must not render it.
- Add tasks through the form.
- Toggle and delete tasks through the task results.
- Keep the search text, status filter and sort direction as view state. They start as an
  empty string, "all" and "newest", typed with StatusFilter and SortDirection, the only
  names the page imports from the task view model.
- Filter, then search, then sort the tasks using the imported functions.
- The statistics come from calculateStatistics for all tasks, not only matching ones.

## Constraints
- Use imported components and functions.
- Do not duplicate business logic or access localStorage directly.
- Do not introduce new dependencies.
