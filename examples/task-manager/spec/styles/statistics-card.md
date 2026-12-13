---
id: styles/statistics-card
type: style
output: styles/statistics-card.module.css
imports:
  - styles/theme
exports:
  - {name: card, kind: css-class}
  - {name: label, kind: css-class}
  - {name: value, kind: css-class}
---

# Statistics Card Styling

- card: padding of --space-lg, surface background, 1px solid border in the border color,
  --radius-md radius.
- label: secondary text color, font size 14px.
- value: font size 32px, font weight 700.
