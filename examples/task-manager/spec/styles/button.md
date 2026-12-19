---
id: styles/button
type: style
output: styles/button.module.css
imports:
  - styles/theme
exports:
  - {name: button, kind: css-class}
  - {name: primary, kind: css-class}
  - {name: secondary, kind: css-class}
  - {name: danger, kind: css-class}
---

# Button Styling

- button: every button is compact, with small rounded corners and a bold label.
- primary: blue with white text, darker blue on hover.
- secondary: white with a grey border and dark text, light grey on hover.
- danger: red with white text, darker red on hover.
- Keyboard focus shows a focus ring just outside the button.
