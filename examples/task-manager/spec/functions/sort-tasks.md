# Sort Tasks

Take a list of @models/task values and a SortDirection from @models/task-view, and return
a new array of the tasks ordered by createdAt.
- "newest" puts the most recently created task first: a task created in 2026 comes before
  a task created in 2025.
- "oldest" puts the earliest created task first: a task created in 2025 comes before a
  task created in 2026.
- Compare the ISO 8601 strings directly with localeCompare: a.createdAt with b.createdAt
  for "oldest", and b.createdAt with a.createdAt for "newest".
- Tasks with equal timestamps keep their relative order.
- Do not mutate the input.
