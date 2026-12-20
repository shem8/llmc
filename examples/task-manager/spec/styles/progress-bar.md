---
exports: [wrapper, header, bar]
---
# Progress Bar Styling

Use the values of @styles/theme.

- wrapper: a column with the header above the bar, close together.
- header: the label on the left and the percentage on the right, in small bold text.
- bar: this class is on the native progress element itself, not on a wrapper around it.
  The progress element loses the browser's own look and border. It is a thin, fully rounded track across the full width in the theme's border
  color, and its filled part is the success green.
