---
imports: [models/statistics, components/progress-bar, styles/dashboard]
---
# Dashboard Header

Show the page title and the overall progress. It receives one prop, statistics, with the
task statistics. Return these elements in a fragment, without
a wrapper element:
- Level-one heading: "My Tasks". The page around it lays it out, so it has no styling of its own.
- A summary paragraph showing the completed and total task counts in the
  form "1 of 3 tasks completed".
- Completion progress bar with the label "Completion".
