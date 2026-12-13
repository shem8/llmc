---
id: pages/statistics
type: page
output: pages/Statistics.tsx
imports:
  - state/task-store
  - components/statistics-card
  - components/progress-bar
  - functions/calculate-statistics
  - styles/statistics
exports:
  - name: Statistics
    kind: component
    props: {}
---

# Statistics Page

Summarize the user's progress.

## Layout
- A main element with the page class.
- Level-one heading: "Statistics".
- An element with the grid class containing four statistics cards, in this order:
  "Total tasks", "Completed tasks", "Pending tasks" and "Completion rate".
- The completion rate is shown with a percent sign, such as 75%.
- Below the grid, a progress bar with the label "Overall progress".

## Behavior
- Read tasks from the imported store with the useTasks hook. The
  application already renders TaskProvider, so this page must not render it.
- Compute all figures with the imported calculateStatistics function.
- Convert numbers to strings for the cards.
