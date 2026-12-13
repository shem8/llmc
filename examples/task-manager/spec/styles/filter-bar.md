---
id: styles/filter-bar
type: style
output: styles/filter-bar.module.css
imports:
  - styles/theme
exports:
  - {name: bar, kind: css-class}
  - {name: group, kind: css-class}
  - {name: option, kind: css-class}
  - {name: active, kind: css-class}
  - {name: sort, kind: css-class}
---

# Filter Bar Styling

- bar: horizontal flex layout that wraps, with a gap of --space-md and items aligned to the
  bottom. Its first child grows to fill the available space with a basis of 200px.
- group: horizontal flex layout with a gap of --space-xs.
- option and sort: surface background, text color, 1px solid border in the border color,
  --radius-sm radius, padding of --space-sm vertically and --space-md horizontally, pointer
  cursor.
- option and sort use the primary color as border color on hover.
- option together with active: primary background, primary border and on-primary text color.
- option and sort show a 3px solid outline in the focus color on keyboard focus.
