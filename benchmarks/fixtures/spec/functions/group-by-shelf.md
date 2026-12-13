---
id: functions/group-by-shelf
type: function
output: functions/groupByShelf.ts
imports:
  - models/book
exports:
  - name: groupByShelf
    kind: function
    signature: "(books: Book[]) => Record<Shelf, Book[]>"
---

# Group by Shelf

Return an object with one array for each of the three shelves. Every shelf is always
present, with an empty array when it has no books. Books keep their original order.
Do not mutate the input.
