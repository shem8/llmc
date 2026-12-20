# Completion Progress Tests

Test @functions/calculate-progress, with lists of @models/task values. Verify:
- Empty list returns zero.
- Three completed tasks out of four return 75.
- One completed task out of three returns 33.
- All completed tasks return 100.
- The input array remains unchanged.
