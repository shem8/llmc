# Statistics Page

Summarize the user's progress, styled with @styles/statistics. The page takes no props.

## Layout
- A main element.
- Level-one heading: "Statistics".
- A grid of four cards, each a @components/statistics-card, in this order:
  "Total tasks", "Completed tasks", "Pending tasks" and "Completion rate".
- The completion rate is shown with a percent sign, such as 75%.
- Below the grid, a @components/progress-bar with the label "Overall progress".

## Behavior
- Read tasks from @state/task-store with the useTasks hook. The
  application already renders TaskProvider, so this page must not render it.
- Compute all figures with @functions/calculate-statistics.
- Convert numbers to strings for the cards.
