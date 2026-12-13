---
id: styles/dashboard
type: style
output: styles/dashboard.module.css
imports:
  - styles/theme
exports:
  - {name: page, kind: css-class}
  - {name: summary, kind: css-class}
---

# Dashboard Styling

- page: vertical grid with a gap of --space-lg, maximum width 760px, centered horizontally,
  padding of --space-xl vertically and --space-md horizontally. Its single column has a
  minimum width of zero.
- summary: secondary text color.
- On screens up to 600px wide, page uses a gap of --space-md and a vertical padding of --space-lg.
