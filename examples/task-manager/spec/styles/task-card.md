---
id: styles/task-card
type: style
output: styles/task-card.module.css
imports:
  - styles/theme
exports:
  - {name: card, kind: css-class}
  - {name: content, kind: css-class}
  - {name: title, kind: css-class}
  - {name: completed, kind: css-class}
  - {name: description, kind: css-class}
  - {name: deleteButton, kind: css-class}
  - {name: checkbox, kind: css-class}
---

# Task Card Styling

- card: horizontal flex layout with vertically centered elements, 16px internal padding and
  12px gap, surface background, 1px solid border in the border color, and a border radius of exactly 8px
  (a literal value, not a theme variable).
- content: fills the available horizontal space and has a minimum width of zero.
- title: font size 16px, and long words wrap with overflow-wrap anywhere.
- completed: strikethrough text in the secondary text color.
- description: secondary text color, font size 14px, long words wrap.
- checkbox: 20px wide and high, does not shrink, accent color is the primary color.
- deleteButton: transparent background, danger color, 1px solid border in the border color,
  --radius-sm radius, padding of --space-xs vertically and --space-sm horizontally, pointer
  cursor. On hover the border uses the danger color.
- checkbox and deleteButton show a 3px solid outline in the focus color on keyboard focus.
