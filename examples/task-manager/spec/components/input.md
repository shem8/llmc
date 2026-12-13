---
id: components/input
type: component
output: components/Input.tsx
imports:
  - styles/input
exports:
  - name: Input
    kind: component
    props:
      id: 'string'
      label: 'string'
      value: 'string'
      onChange: '(value: string) => void'
      type: '"text" | "search"'
      error: 'string | null'
---

# Input

A labelled single-line text input.

## Layout
- A wrapper element with the field class.
- A label element with the label class, associated with the input through id.
- An input element with the input class, and the given id, type and value.
- If error is not null, a paragraph with the error class, the role "alert" and the id
  formed by the input id followed by "-error". Otherwise render no paragraph.

## Behavior
- Changing the text calls onChange with the new value.

## Accessibility
- Set aria-invalid to true when there is an error and to false otherwise.
- When there is an error, aria-describedby refers to the paragraph. Otherwise it is undefined.
