---
id: components/statistics-card
type: component
output: components/StatisticsCard.tsx
imports:
  - styles/statistics-card
exports:
  - name: StatisticsCard
    kind: component
    props:
      label: 'string'
      value: 'string'
---

# Statistics Card

Show one labelled figure.
- A wrapper element with the card class.
- A paragraph with the label class that shows the label.
- A paragraph with the value class that shows the value.
