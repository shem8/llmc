---
imports: [models/task, models/task-view]
---
# Sort Tasks

Take a list of tasks and a sort direction, and return a new array of the tasks ordered by
createdAt.
- "newest" is descending order: a task created in 2026 comes before a task created in 2025.
- "oldest" is ascending order: a task created in 2025 comes before a task created in 2026.
- Compare the ISO 8601 strings directly with localeCompare.
- Tasks with equal timestamps keep their relative order.
- Do not mutate the input.
