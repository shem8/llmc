# Dashboard Page

Display and manage the user's tasks, styled with @styles/dashboard. The page takes no
props.

## Layout
- A main element.
- @components/dashboard-header, which receives the statistics of all tasks.
- @components/task-form.
- @components/filter-bar with the search text, the status filter and the sort direction.
- @components/task-results with the matching tasks, and as total the number of all tasks,
  not only the matching ones.

## Behavior
- Read tasks and operations from @state/task-store with the useTasks hook. The
  application already renders TaskProvider, so this page must not render it.
- Add tasks through the form.
- Toggle and delete tasks through the task results.
- Keep the search text, status filter and sort direction as view state. They start as an
  empty string, "all" and "newest", typed with StatusFilter and SortDirection, the only
  names the page imports from @models/task-view.
- Filter the tasks with @functions/filter-tasks, then search them with
  @functions/search-tasks, then sort them with @functions/sort-tasks.
- The statistics come from @functions/calculate-statistics for all tasks, not only
  matching ones.

## Constraints
- Use imported components and functions.
- Do not duplicate business logic or access localStorage directly.
- Do not introduce new dependencies.
