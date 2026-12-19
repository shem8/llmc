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

- card: each task sits on its own white card, in the theme's surface color, with a thin grey border, slightly rounded
  corners and comfortable padding. Its parts are in a row, vertically centered: the
  checkbox on the left, the text in the middle and the Delete button on the right.
- content: the text takes the remaining width and may shrink, so long text wraps instead
  of widening the card.
- title: body-size text. Very long words break onto the next line.
- completed: added to the title itself when the task is completed. The title is then
  crossed out and greyed.
- description: small secondary text. Long words break.
- checkbox: a little larger than the browser default, never squeezed, checked in blue.
- deleteButton: a quiet button with red text, no background and a thin grey border that
  turns red on hover.
- checkbox and deleteButton show a focus ring on keyboard focus.
