---
id: tests/retry-delay
type: test
output: tests/retryDelay.test.ts
imports:
  - functions/retry-delay
exports: []
---

# Retry policy tests

- The first retry waits 1000 ms.
- The third retry waits 4000 ms.
- The fourth retry returns null.
