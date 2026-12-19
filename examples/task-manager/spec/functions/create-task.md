---
imports: [models/task]
---
# Create Task

Take an ID, a title, a description and a creation time, in that order, and return a new
pending task.
- The ID and the creation time become id and createdAt unchanged.
- Remove leading and trailing whitespace from the title and the description.
- The status is pending and completedAt is null.
- The function must be pure.
