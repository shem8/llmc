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

- bar: the search field, the status buttons and the sort button in one row, aligned at the
  bottom, wrapping onto more rows when there is no room. The first element inside the
  bar, the search field, grows to take the remaining width and is about 200 pixels wide at
  least.
- group: the status buttons close together in a row.
- option and sort: white buttons with a grey border, small rounded corners and dark text.
  The border turns blue on hover.
- option with active: the selected status is blue with white text.
- option and sort show a focus ring on keyboard focus.
