---
id: tests/average-rating
type: test
output: tests/averageRating.test.ts
imports:
  - models/book
  - functions/average-rating
exports: []
---

# Average Rating Tests

Verify:
- An empty list returns 0.
- Books without a rating are ignored.
- Ratings 4, 4 and 5 return 4.3.
