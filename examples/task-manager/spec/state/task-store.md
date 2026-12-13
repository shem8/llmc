---
id: state/task-store
type: state
output: state/TaskStore.tsx
imports:
  - models/task
  - functions/create-task
  - functions/toggle-task
exports:
  - name: TaskProvider
    kind: component
    props:
      children: React.ReactNode
  - name: useTasks
    kind: function
    signature: "() => TaskStore"
  - name: TaskStore
    kind: type
---

# Task Store

Provide shared state using React Context.

## Public state
TaskStore is an interface with:
- tasks: Task[]

## Public operations
TaskStore also contains these functions:
- addTask(title: string, description: string): void
- toggleTask(id: string): void
- deleteTask(id: string): void

## Behavior
- Initialize from localStorage using key "llmc.tasks.v1".
- If no stored tasks exist or stored data is malformed, use an empty array. One malformed
  element makes the whole stored list malformed; do not keep its other elements.
- Stored data is malformed when it is not valid JSON, is not an array, or contains an
  element that is not an object with a string id, a string title, a string description,
  a status of "pending" or "completed", a string createdAt, and a completedAt that is a
  string or null.
- Persist the tasks to localStorage as JSON whenever they change.
- Use the imported functions for creation and toggling. The imported toggleTask works on
  one task, so import it under the local name toggleTaskStatus to avoid a conflict with
  the operation of the same name.
- New tasks are added at the end of the list.
- Generate task IDs at runtime with crypto.randomUUID.
- Generate timestamps at runtime with new Date().toISOString().
- Update state immutably.
- useTasks exposes the public state and operations.
