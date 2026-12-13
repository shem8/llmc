---
id: tests/calculate-progress
type: test
output: tests/calculateProgress.test.ts
imports:
  - models/task
  - functions/calculate-progress
exports: []
---

# Completion Progress Tests

Verify:
- Empty list returns zero.
- Three completed tasks out of four return 75.
- One completed task out of three returns 33.
- All completed tasks return 100.
- The input array remains unchanged.
