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

- field: the label above the input, close together.
- label: small bold text.
- input: full width, white, with a grey border, small rounded corners and a little
  padding. Its border is red when its aria-invalid attribute is "true", and it shows a
  focus ring on keyboard focus.
- error: small red text.
