---
id: state/task-store
type: state
output: state/TaskStore.tsx
imports:
  - models/task
  - functions/create-task
  - functions/parse-tasks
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
- Initialize with the result of parseTasks for the localStorage value of key "llmc.tasks.v1".
- Persist the tasks to localStorage as JSON whenever they change.
- Use the imported functions for creation and toggling. The imported toggleTask works on
  one task, so import it under the local name toggleTaskStatus to avoid a conflict with
  the operation of the same name.
- New tasks are added at the end of the list.
- Generate task IDs at runtime with crypto.randomUUID.
- Generate timestamps at runtime with new Date().toISOString().
- Update state immutably.
- useTasks exposes the public state and operations.
