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
- A wrapper element with the wrapper class.
- A header element with the header class, containing one span with the label and one span
  with the value followed by a percent sign, such as 75%.
- A native progress element with the bar class, the given value, a maximum of 100, and
  the label as its aria-label.
