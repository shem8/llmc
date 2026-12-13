---
id: components/rating
type: component
output: components/Rating.tsx
imports: []
exports:
  - name: Rating
    kind: component
    props:
      value: 'number | null'
      onChange: '(value: number) => void'
---

# Rating

Let the user rate from 1 to 5.
- Render an element with the role "group" and the aria-label "Rating".
- It contains five buttons with the texts 1, 2, 3, 4 and 5.
- The button that equals the value has aria-pressed set to true, the others false.
- Clicking a button calls onChange with its number.
