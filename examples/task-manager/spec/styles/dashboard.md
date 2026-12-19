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

- page: one column of sections, no wider than about 760 pixels, centered on the screen with
  roomy space between the sections and around the column, and tighter spacing on phones.
  The sections are not centered inside the column: each one stretches across its full
  width, and content never makes the column wider than the screen.
- summary: secondary text.
