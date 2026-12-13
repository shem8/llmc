---
id: functions/search-tasks
type: function
output: functions/searchTasks.ts
imports:
  - models/task
exports:
  - name: searchTasks
    kind: function
    signature: "(tasks: Task[], query: string) => Task[]"
---

# Search Tasks

Return the tasks whose title contains the query, in their original order.
- Ignore upper and lower case.
- Ignore whitespace around the query.
- An empty query returns every task.
- Always return a new array. Do not mutate the input.
