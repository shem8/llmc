# Filter Tasks

Take a list of @models/task values and a StatusFilter from @models/task-view, and return
the tasks that match the filter, in their original order.
- The filter "all" returns every task.
- The filters "pending" and "completed" return the tasks with that status.
- Always return a new array. Do not mutate the input.
