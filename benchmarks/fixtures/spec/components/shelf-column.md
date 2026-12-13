---
id: components/shelf-column
type: component
output: components/ShelfColumn.tsx
imports:
  - models/book
  - components/book-row
exports:
  - name: ShelfColumn
    kind: component
    props:
      heading: 'string'
      books: 'Book[]'
      onRate: '(id: string, rating: number) => void'
      onRemove: '(id: string) => void'
---

# Shelf Column

A section with a level-two heading that shows the heading followed by the number of books in
parentheses, such as "Reading (2)".
- If there are books, show an unordered list with one BookRow per book.
- If there are none, show a paragraph with the text "Nothing here yet".
