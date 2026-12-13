---
id: functions/validate-task
type: function
output: functions/validateTask.ts
imports: []
exports:
  - name: validateTask
    kind: function
    signature: "(title: string) => string | null"
---

# Validate Task

Check the title of a task before it is created.
- Return "Title is required" if the title is empty or contains only whitespace.
- Return "Title must be 100 characters or fewer" if the title without surrounding whitespace is longer than 100 characters.
- Return null if the title is valid.
