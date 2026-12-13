---
id: components/book-row
type: component
output: components/BookRow.tsx
imports:
  - models/book
  - components/rating
  - styles/book-row
exports:
  - name: BookRow
    kind: component
    props:
      book: 'Book'
      onRate: '(id: string, rating: number) => void'
      onRemove: '(id: string) => void'
---

# Book Row

Show one book in a list item with the row class.
- A span with the title class shows the title.
- A span with the meta class shows the author and the page count in the form "Ursula K. Le Guin, 304 pages".
- Show the Rating control only when the book is on the shelf "finished". Rating calls onRate with the book ID and the number.
- A button with the remove class, the text "Remove" and the aria-label "Remove TITLE", where TITLE is the book title. Clicking it calls onRemove with the book ID.
