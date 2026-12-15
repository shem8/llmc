---
id: styles/empty-state
type: style
output: styles/empty-state.module.css
imports:
  - styles/theme
exports:
  - {name: empty, kind: css-class}
  - {name: heading, kind: css-class}
  - {name: message, kind: css-class}
---

# Empty State Styling

- empty: block display with center-aligned text, so the message is below the heading.
  Padding of --space-xl, 1px dashed border in the border color, --radius-md radius.
- heading: font weight 600.
- message: secondary text color.
