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

- navbar: a white bar, in the theme's surface color, across the top with a grey line under it, the brand on the left and
  the links on the right. On narrow screens they wrap.
- brand: bold, a little larger than body text.
- links: the links in a row, close together.
- link: bold secondary text without underline, with small rounded corners. Dark text on
  hover.
- link with active: the link of the current page is blue on the grey page color.
- link shows a focus ring on keyboard focus.
