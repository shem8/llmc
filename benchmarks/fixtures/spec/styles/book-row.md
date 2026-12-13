---
id: styles/book-row
type: style
output: styles/book-row.module.css
imports:
  - styles/tokens
exports:
  - {name: row, kind: css-class}
  - {name: title, kind: css-class}
  - {name: meta, kind: css-class}
  - {name: remove, kind: css-class}
---

# Book Row Styling

- row: horizontal flex layout, vertically centered, gap of --gap, 1px solid bottom border in the line color.
- title: font weight 600 and fills the available space.
- meta: font size 13px.
- remove: transparent background, no border, accent text color, pointer cursor. On hover the text is underlined.
- remove shows a 2px solid accent outline on keyboard focus.
