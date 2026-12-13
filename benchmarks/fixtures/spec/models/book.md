---
id: models/book
type: model
output: models/book.ts
imports: []
exports:
  - {name: Book, kind: type}
  - {name: Shelf, kind: type}
---

# Book

A book has these required properties:
- id: string
- title: string
- author: string
- pages: number
- shelf: Shelf
- rating: number or null

Shelf is one of "wishlist", "reading" or "finished".
