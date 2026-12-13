---
id: pages/summary
type: page
output: pages/SummaryPage.tsx
imports:
  - state/library
  - functions/summarize
exports:
  - name: SummaryPage
    kind: component
    props: {}
---

# Summary Page

- A main element with the level-one heading "Summary".
- A description list with three entries: "Books", "Pages read" and "Average rating", showing the
  values computed by summarize for all books of the shared library.
