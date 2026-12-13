---
id: pages/library
type: page
output: pages/LibraryPage.tsx
imports:
  - state/library
  - components/add-book
  - components/shelf-column
  - functions/group-by-shelf
  - styles/library
exports:
  - name: LibraryPage
    kind: component
    props: {}
---

# Library Page

- A main element with the page class and the level-one heading "My Library".
- The AddBook form, which adds to the shared library.
- An element with the columns class containing three shelf columns in this order, with the headings
  "Wishlist", "Reading" and "Finished".
- Group the books with groupByShelf. Rating and removing use the shared library.
