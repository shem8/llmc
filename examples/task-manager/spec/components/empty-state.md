---
id: components/empty-state
type: component
output: components/EmptyState.tsx
imports:
  - styles/empty-state
exports:
  - name: EmptyState
    kind: component
    props:
      title: 'string'
      message: 'string'
---

# Empty State

Explain that there is nothing to show.
- A wrapper element with the empty class and the role "status".
- A paragraph with the heading class that shows the title.
- A paragraph with the message class that shows the message.
