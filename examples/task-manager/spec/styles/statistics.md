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

- page: vertical grid with a gap of --space-lg, maximum width 760px, centered horizontally,
  padding of --space-xl vertically and --space-md horizontally.
- grid: grid with four equal columns and a gap of --space-md.
- On screens up to 700px wide, grid has two equal columns.
- On screens up to 600px wide, page has a vertical padding of --space-lg.
