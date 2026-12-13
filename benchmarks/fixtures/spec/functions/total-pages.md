---
id: functions/total-pages
type: function
output: functions/totalPages.ts
imports:
  - models/book
exports:
  - name: totalPages
    kind: function
    signature: "(books: Book[]) => number"
---

# Total Pages

Return the sum of the pages of all finished books. Books on other shelves do not count.
Return zero when there are none.
