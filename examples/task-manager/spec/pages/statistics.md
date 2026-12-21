# Statistics Page

Summarize the user's progress. It receives nothing.

## Layout
- A main element.
- Level-one heading: "Statistics".
- A grid of four cards, each a @components/statistics-card, in this order:
  "Total tasks", "Completed tasks", "Pending tasks" and "Completion rate".
- The completion rate is shown with a percent sign, such as 75%.
- Below the grid, a @components/progress-bar with the label "Overall progress".

## Behavior
- Read tasks from @state/task-store. The application already provides the store, so
  this page must not provide it again.
- Compute all figures with @functions/calculate-statistics.
- Convert numbers to strings for the cards.
