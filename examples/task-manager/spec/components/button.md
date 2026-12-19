---
imports: [styles/button]
---
# Button

A reusable button. It receives its content as children, a variant, which is "primary",
"secondary" or "danger", a type, which is "button" or "submit", and an optional onClick.
- Render a native button element with the given type and children.
- Call onClick when the button is activated, if it is provided.
- The button element has two looks at once: the common button look, and the look of its
  variant.
