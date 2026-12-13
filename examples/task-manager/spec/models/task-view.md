---
id: models/task-view
type: model
output: models/taskView.ts
imports: []
exports:
  - name: StatusFilter
    kind: type
  - name: SortDirection
    kind: type
---

# Task View Options

StatusFilter is one of "all", "pending" or "completed".
SortDirection is one of "newest" or "oldest".
