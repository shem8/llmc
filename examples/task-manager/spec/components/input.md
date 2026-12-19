---
imports: [styles/input]
---
# Input

A labelled single-line text input. It receives an id, a label, the current value,
onChange, a type, which is "text" or "search", and an error message, which is null when
there is no error.

## Layout
- A wrapper element.
- A label element, associated with the input through id.
- An input element with the given id, type and value.
- If error is not null, a paragraph with the role "alert" and the id
  formed by the input id followed by "-error". Otherwise render no paragraph.

## Behavior
- Changing the text calls onChange with the new value.

## Accessibility
- Set aria-invalid to true when there is an error and to false otherwise.
- When there is an error, aria-describedby refers to the paragraph. Otherwise it is undefined.
