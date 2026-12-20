# Filter Tasks Tests

Test @functions/filter-tasks. Use a list of @models/task values with one pending task
followed by one completed task. Verify:
- The filter "all" returns both tasks in order.
- The filter "pending" returns only the pending task.
- The filter "completed" returns only the completed task.
- The result is a new array and the input remains unchanged.
