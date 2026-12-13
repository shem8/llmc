---
id: styles/library
type: style
output: styles/library.module.css
imports:
  - styles/tokens
exports:
  - {name: page, kind: css-class}
  - {name: columns, kind: css-class}
---

# Library Styling

- page: centered, maximum width 900px, padding of 24px, paper background and ink text color.
- columns: grid with three equal columns and a gap of --gap. On screens up to 640px wide there is one column.
