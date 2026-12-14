---
id: app
type: app
output: App.tsx
imports:
  - functions/retry-delay
  - styles/global
exports:
  - name: App
    kind: component
    props: {}
---

# Retry schedule

Show what the retry policy does, starting at retry 1 and stopping at the first
retry for which retryDelay returns null.

Show a main element with:
- A level-one heading "Retry policy".
- An ordered list with one item for each retry, such as "Wait 1000 ms".
- A paragraph "Then give up.".

Do not use a router.
