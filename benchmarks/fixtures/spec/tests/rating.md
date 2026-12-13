---
id: tests/rating
type: test
output: tests/Rating.test.tsx
imports:
  - components/rating
exports: []
---

# Rating Tests

Verify:
- Five buttons are shown.
- The button named "3" has the attribute aria-pressed equal to "true" when the value is 3.
- Clicking the button named "5" calls onChange with 5.
