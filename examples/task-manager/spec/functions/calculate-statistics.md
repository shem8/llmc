---
imports: [models/task, models/statistics, functions/calculate-progress]
---
# Calculate Statistics

Take a list of tasks and return their statistics.
- total is the number of tasks.
- completed is the number of tasks whose status is completed.
- pending is the number of tasks whose status is pending.
- completionPercentage is the result of the imported calculateProgress function.
- The function must be pure.
