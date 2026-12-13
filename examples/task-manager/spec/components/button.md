---
id: components/button
type: component
output: components/Button.tsx
imports:
  - styles/button
exports:
  - name: Button
    kind: component
    props:
      children: 'React.ReactNode'
      variant: '"primary" | "secondary" | "danger"'
      type: '"button" | "submit"'
      onClick?: '() => void'
---

# Button

A reusable button.
- Render a native button element with the given type and children.
- Call onClick when the button is activated, if it is provided.
- The button has two classes: the button class, and the class selected by the variant.
