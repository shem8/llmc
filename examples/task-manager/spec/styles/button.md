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

- The button class: padding of --space-sm vertically and --space-md horizontally, 1px solid
  transparent border, --radius-sm radius, font weight 600, pointer cursor.
- primary: primary background with the on-primary text color, and the primary hover color
  as background on hover.
- secondary: surface background, text color, border color, and the theme background color
  as background on hover.
- danger: danger background with the on-primary text color, and the danger hover color as
  background on hover.
- Keyboard focus shows a 3px solid outline in the focus color with a 2px offset.
