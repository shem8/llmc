---
id: styles/statistics
type: style
output: styles/statistics.module.css
imports:
  - styles/theme
exports:
  - {name: page, kind: css-class}
  - {name: grid, kind: css-class}
---

# Statistics Styling

- page: vertical grid with a gap of --space-lg, maximum width 760px, centered on the page with
  automatic side margins while its children use its full width,
  padding of --space-xl vertically and --space-md horizontally. Its single column has a
  minimum width of zero.
- grid: grid with four equal columns and a gap of --space-md.
- On screens up to 700px wide, page has a vertical padding of --space-lg and grid has two
  equal columns.
