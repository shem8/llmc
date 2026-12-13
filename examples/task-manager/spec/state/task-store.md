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
- The stored value is valid only if it is JSON for an array in which every element is a task.
  An element is a task if it is an object with a string id, a string title, a string
  description, a status of "pending" or "completed", a string createdAt, and a completedAt
  that is a string or null.
- If the stored value is valid, use the whole array. In every other case, including a
  missing value, use an empty array. Use the array method every for this check and never
  filter out individual elements.
- Handle an invalid stored value silently. Do not log anything.
- Persist the tasks to localStorage as JSON whenever they change.
- Use the imported functions for creation and toggling. The imported toggleTask works on
  one task, so import it under the local name toggleTaskStatus to avoid a conflict with
  the operation of the same name.
- New tasks are added at the end of the list.
- Generate task IDs at runtime with crypto.randomUUID.
- Generate timestamps at runtime with new Date().toISOString().
- Update state immutably.
- useTasks exposes the public state and operations.
