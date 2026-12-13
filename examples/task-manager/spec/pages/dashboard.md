---
id: pages/dashboard
type: page
output: pages/Dashboard.tsx
imports:
  - state/task-store
  - models/task-view
  - components/task-list
  - components/task-form
  - components/progress-bar
  - components/filter-bar
  - components/empty-state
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
- A main element with the page class.
- Level-one heading: "My Tasks".
- A paragraph with the summary class showing the completed and total task counts in the
  form "1 of 3 tasks completed".
- Completion progress bar with the label "Completion".
- Task creation form.
- Filter bar with the search text, the status filter and the sort direction.
- List of matching tasks.

## Behavior
- Read tasks and operations from the imported store with the useTasks hook. The
  application already renders TaskProvider, so this page must not render it.
- Add tasks through the form.
- Toggle and delete tasks through the task list.
- Keep the search text, status filter and sort direction as view state. They start as an
  empty string, "all" and "newest".
- Filter, then search, then sort the tasks using the imported functions.
- Counts and progress come from calculateStatistics for all tasks, not only matching ones.
- If there are no tasks at all, show an empty state with the title "No tasks yet" and the
  message "Add your first task to get started." instead of the list.
- If tasks exist but none match, show an empty state with the title "No matching tasks"
  and the message "Try a different search or filter." instead of the list.

## Constraints
- Use imported components and functions.
- Do not duplicate business logic or access localStorage directly.
- Do not introduce new dependencies.
