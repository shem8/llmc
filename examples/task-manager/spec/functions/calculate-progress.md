---
imports: [models/task]
---
# Calculate Task Completion Progress

Take a list of tasks and return the percentage of them whose status is completed.
- Return zero if the list is empty.
- Divide completed tasks by total tasks and multiply by 100.
- Round to the nearest integer.
- Return a value between 0 and 100.
- Do not mutate the input. The function must be pure.
