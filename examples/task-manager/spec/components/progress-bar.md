---
id: components/progress-bar
type: component
output: components/ProgressBar.tsx
imports:
  - styles/progress-bar
exports:
  - name: ProgressBar
    kind: component
    props:
      value: 'number'
      label: 'string'
---

# Progress Bar

Show a completion percentage.
- A wrapper element.
- A header element, containing one span with the label and one span
  with the value followed by a percent sign, such as 75%.
- A native progress element with the given value, a maximum of 100, and
  the label as its aria-label.
