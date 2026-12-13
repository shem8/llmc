---
id: functions/summarize
type: function
output: functions/summarize.ts
imports:
  - models/book
  - models/summary
  - functions/total-pages
  - functions/average-rating
exports:
  - name: summarize
    kind: function
    signature: "(books: Book[]) => Summary"
---

# Summarize

- books is the number of books on all shelves.
- pages is the result of totalPages.
- averageRating is the result of averageRating.
