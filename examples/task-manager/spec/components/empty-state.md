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
- A wrapper element with the role "status".
- A paragraph that shows the title.
- A paragraph that shows the message.
