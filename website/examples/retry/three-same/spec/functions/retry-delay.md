---
id: functions/retry-delay
type: function
output: functions/retryDelay.ts
imports: []
exports:
  - name: retryDelay
    kind: function
    signature: "(retry: number) => number | null"
---

# Retry policy

Retry a failed request up to three times.
Wait one second before the first retry, and keep the wait the same each time.
This gives a struggling server room to recover.

retry is the number of the retry, starting at 1. Return how many milliseconds to
wait before it, or null when no retries are left.
