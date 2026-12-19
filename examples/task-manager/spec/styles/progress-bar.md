---
id: styles/progress-bar
type: style
output: styles/progress-bar.module.css
imports:
  - styles/theme
exports:
  - {name: wrapper, kind: css-class}
  - {name: header, kind: css-class}
  - {name: bar, kind: css-class}
---

# Progress Bar Styling

- wrapper: a column with the header above the bar, close together.
- header: the label on the left and the percentage on the right, in small bold text.
- bar: set on the native progress element itself, which loses the browser's own look and
  border. It is a thin, fully rounded track across the full width in the theme's border
  color, and its filled part is the success green.
