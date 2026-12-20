---
exports: [
  --color-background, --color-surface, --color-border, --color-text,
  --color-text-secondary, --color-primary, --color-primary-hover, --color-on-primary,
  --color-success, --color-danger, --color-danger-hover, --color-focus, --space-xs,
  --space-sm, --space-md, --space-lg, --space-xl, --radius-sm, --radius-md, --font-family,
  --font-size-small, --font-size-body, --font-size-large
]
---
# Theme

A calm, plain look: a light grey page with white panels, dark navy text and one blue for
the main actions. The theme only defines these values, all inside one rule for the root
element, :root. It styles nothing itself.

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
