---
imports: [models/task, functions/create-task, functions/parse-tasks, functions/toggle-task]
exports: [TaskProvider, useTasks, TaskStore]
---
# Task Store

Share the tasks between pages, using React Context.

## What it provides
- TaskProvider wraps the part of the application that uses the tasks. It receives that
  part as its children.
- useTasks returns a TaskStore, with:
  - tasks, the list of tasks
  - addTask, which adds a task from a title and a description
  - toggleTask, which switches a task between pending and completed, by its ID
  - deleteTask, which removes a task, by its ID
- None of the operations return anything.

## Behavior
- Start with the tasks parseTasks reads from the localStorage value of key "llmc.tasks.v1".
- Persist the tasks to localStorage as JSON whenever they change.
- Create and toggle tasks with the imported functions. The imported toggleTask works on
  one task, so import it under the local name toggleTaskStatus to avoid a conflict with
  the operation of the same name.
- New tasks are added at the end of the list.
- New task IDs come from crypto.randomUUID, and times from new Date().toISOString().
- Never change the task list in place: replace it.
