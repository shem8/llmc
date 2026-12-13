---
id: components/add-book
type: component
output: components/AddBook.tsx
imports:
  - functions/parse-pages
exports:
  - name: AddBook
    kind: component
    props:
      onAdd: '(title: string, author: string, pages: number) => void'
---

# Add Book

A form with three labelled text inputs, "Title", "Author" and "Pages", and a submit button "Add book".
- All inputs are controlled and start empty. Disable native validation with noValidate.
- On submit, prevent the default action. If the title without surrounding whitespace is empty, show
  the error "Title is required". Otherwise parse the pages with parsePages, and if that
  fails show its message as the error.
- If there is no error, call onAdd with the trimmed title, the trimmed author and the parsed number, then
  clear all inputs and the error.
- The error is a paragraph with the role "alert". Render it only when there is an error.
