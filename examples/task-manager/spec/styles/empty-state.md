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

- empty: a box with a dashed grey border, medium rounded corners and roomy padding, with
  its text centered and the heading above the message.
- heading: bold.
- message: secondary text.
