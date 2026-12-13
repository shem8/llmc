---
id: functions/average-rating
type: function
output: functions/averageRating.ts
imports:
  - models/book
exports:
  - name: averageRating
    kind: function
    signature: "(books: Book[]) => number"
---

# Average Rating

Return the mean rating of all books that have a rating, rounded to one decimal place.
Books whose rating is null are ignored. Return zero when no book has a rating.
