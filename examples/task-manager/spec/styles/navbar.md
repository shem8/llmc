---
id: styles/navbar
type: style
output: styles/navbar.module.css
imports:
  - styles/theme
exports:
  - {name: navbar, kind: css-class}
  - {name: brand, kind: css-class}
  - {name: links, kind: css-class}
  - {name: link, kind: css-class}
  - {name: active, kind: css-class}
---

# Navigation Bar Styling

- navbar: horizontal flex layout, vertically centered, with its children at opposite ends.
  It wraps, with a gap of --space-md, padding of --space-md vertically and --space-lg
  horizontally, surface background and a 1px solid bottom border in the border color.
- brand: font weight 700, font size 18px.
- links: horizontal flex layout with a gap of --space-sm.
- link: secondary text color, no underline, font weight 600, padding of --space-xs
  vertically and --space-sm horizontally, --radius-sm radius. Text color on hover.
- link together with active: primary color and theme background color as background.
- link shows a 3px solid outline in the focus color on keyboard focus.
