---
id: components/dashboard-header
type: component
output: components/DashboardHeader.tsx
imports:
  - models/statistics
  - components/progress-bar
  - styles/dashboard
exports:
  - name: DashboardHeader
    kind: component
    props:
      statistics: 'Statistics'
---

# Dashboard Header

Show the page title and the overall progress. Return these elements in a fragment, without
a wrapper element:
- Level-one heading: "My Tasks".
- A paragraph with the summary class showing the completed and total task counts in the
  form "1 of 3 tasks completed".
- Completion progress bar with the label "Completion".
