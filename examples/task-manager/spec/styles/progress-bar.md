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

- wrapper: vertical flex layout with a gap of --space-xs.
- header: horizontal flex layout that places its two children at opposite ends, with font
  size 14px and font weight 600.
- bar: a native progress element. Full width, 10px high, no border, native appearance
  removed, fully rounded corners with hidden overflow, border color as background.
- The filled part of bar uses the success color as background. Style it in two separate rules:
  one for .bar::-webkit-progress-value and one for .bar::-moz-progress-bar.
- A third rule for .bar::-webkit-progress-bar uses the border color as background.
