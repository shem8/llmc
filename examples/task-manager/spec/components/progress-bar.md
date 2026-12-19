---
imports: [styles/progress-bar]
---
# Progress Bar

Show a completion percentage. It receives the percentage, from 0 to 100, as value, and a
label.
- A wrapper element.
- A header element, containing one span with the label and one span
  with the value followed by a percent sign, such as 75%.
- A native progress element with the given value, a maximum of 100, and
  the label as its aria-label.
