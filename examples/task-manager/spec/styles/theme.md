---
id: styles/theme
type: style
output: styles/theme.css
imports: []
exports:
  - {name: "--color-background", kind: css-custom-property}
  - {name: "--color-surface", kind: css-custom-property}
  - {name: "--color-border", kind: css-custom-property}
  - {name: "--color-text", kind: css-custom-property}
  - {name: "--color-text-secondary", kind: css-custom-property}
  - {name: "--color-primary", kind: css-custom-property}
  - {name: "--color-primary-hover", kind: css-custom-property}
  - {name: "--color-on-primary", kind: css-custom-property}
  - {name: "--color-success", kind: css-custom-property}
  - {name: "--color-danger", kind: css-custom-property}
  - {name: "--color-danger-hover", kind: css-custom-property}
  - {name: "--color-focus", kind: css-custom-property}
  - {name: "--space-xs", kind: css-custom-property}
  - {name: "--space-sm", kind: css-custom-property}
  - {name: "--space-md", kind: css-custom-property}
  - {name: "--space-lg", kind: css-custom-property}
  - {name: "--space-xl", kind: css-custom-property}
  - {name: "--radius-sm", kind: css-custom-property}
  - {name: "--radius-md", kind: css-custom-property}
  - {name: "--font-family", kind: css-custom-property}
  - {name: "--font-size-small", kind: css-custom-property}
  - {name: "--font-size-body", kind: css-custom-property}
  - {name: "--font-size-large", kind: css-custom-property}
---

# Theme

A calm, plain look: a light grey page with white panels, dark navy text and one blue for
the main actions. The theme only defines these values, on the root element. It styles
nothing itself.

Colors:
- The page is a light cool grey, #f4f5f7. Panels and cards are white.
- Borders are a soft grey, #d9dce3.
- Text is a dark navy, #1c2130. Secondary text, such as descriptions and labels, is a
  slate grey, #5a6275.
- Main actions are blue, #3454d1, with white text, and a darker blue on hover.
- Success is green, #1f7a4d.
- Destructive actions are red, #b3261e, and a darker red on hover.
- The keyboard focus ring is a light blue, #7b93f5.

Spacing comes in five steps, from tight to roomy. Corners come in two sizes, small and
medium, both only slightly rounded. Text uses the system font, in three sizes: small, body
and large.
