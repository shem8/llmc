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

- wrapper: the header above the bar, close together.
- header: the label on the left and the percentage on the right, in small bold text.
- bar: a thin, fully rounded track across the full width, without the browser's own
  progress bar look. The empty part of the track is in the theme's border color, and the
  filled part is the success green.
