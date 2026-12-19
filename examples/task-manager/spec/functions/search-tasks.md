---
imports: [models/task]
---
# Search Tasks

Take a list of tasks and a search query, and return the tasks whose title contains the
query, in their original order.
- Ignore upper and lower case.
- Ignore whitespace around the query.
- An empty query returns every task.
- Always return a new array. Do not mutate the input.
