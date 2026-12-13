---
id: styles/input
type: style
output: styles/input.module.css
imports:
  - styles/theme
exports:
  - {name: field, kind: css-class}
  - {name: label, kind: css-class}
  - {name: input, kind: css-class}
  - {name: error, kind: css-class}
---

# Input Styling

- field: vertical flex layout with a gap of --space-xs.
- label: font size 14px, font weight 600.
- input: full width, padding of --space-sm, 1px solid border in the border color,
  --radius-sm radius, surface background and text color.
- input with the attribute aria-invalid="true": border in the danger color.
- input with keyboard focus: 3px solid outline in the focus color.
- error: danger color, font size 14px.
