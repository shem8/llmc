# Button

A reusable button, styled with @styles/button. It receives its content as children, a
variant, which is "primary",
"secondary" or "danger", a type, which is "button" or "submit", and an optional onClick.
- Render a native button element with the given type and children.
- Call onClick when the button is activated, if it is provided.
- The button element always has two classes: button, and the class named after its
  variant.
