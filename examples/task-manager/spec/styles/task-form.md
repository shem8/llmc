---
id: styles/task-form
type: style
output: styles/task-form.module.css
imports:
  - styles/theme
exports:
  - {name: form, kind: css-class}
---

# Task Form Styling

- form: grid with a gap of --space-md, padding of --space-md, surface background, 1px solid
  border in the border color, --radius-md radius.
- The last child of form is aligned to the start horizontally with justify-self.
