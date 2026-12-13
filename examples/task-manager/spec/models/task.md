---
id: models/task
type: model
output: models/task.ts
imports: []
exports:
  - name: Task
    kind: type
  - name: TaskStatus
    kind: type
---

# Task

A task contains:
- id: string
- title: string
- description: string
- status: TaskStatus
- createdAt: string, an ISO 8601 timestamp
- completedAt: string or null, an ISO 8601 timestamp when completed

TaskStatus is one of "pending" or "completed".
All properties are required.
