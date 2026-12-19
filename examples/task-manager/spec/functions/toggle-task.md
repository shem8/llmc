---
imports: [models/task]
---
# Toggle Task

Take a task and the current time as an ISO 8601 string, and return a copy of the task with
the opposite status.
- A pending task becomes completed and completedAt is set to the current time.
- A completed task becomes pending and completedAt is set to null.
- All other properties stay the same. Do not mutate the input.
