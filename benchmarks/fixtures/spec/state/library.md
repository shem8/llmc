---
id: state/library
type: state
output: state/Library.tsx
imports:
  - models/book
exports:
  - name: LibraryProvider
    kind: component
    props:
      children: 'React.ReactNode'
  - name: useLibrary
    kind: function
    signature: "() => Library"
  - {name: Library, kind: type}
---

# Library

Shared state using React Context. Library is an interface with:
- books: Book[]
- addBook(title: string, author: string, pages: number): void
- rateBook(id: string, rating: number): void
- removeBook(id: string): void

Behavior:
- The list starts empty and is not persisted.
- A new book gets an ID from crypto.randomUUID, the shelf "wishlist" and the rating null, and is added at the end.
- rateBook replaces the rating of the book with that ID.
- removeBook removes the book with that ID.
