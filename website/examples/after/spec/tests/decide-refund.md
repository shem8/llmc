---
id: tests/decide-refund
type: test
output: tests/decideRefund.test.ts
imports:
  - models/refund
  - functions/decide-refund
exports: []
---

# Refund tests

Every request in these tests sets all four properties. Unless a line says otherwise, the
request is for $40, not damaged, delivered 5 days ago, by a customer of 0 years. Verify:
- That request is approved.
- A damaged item is approved after 90 days.
- A request after 31 days is rejected, and one after 30 days is approved.
- A refund of $501 asks a manager, and one of $500 is approved.
- A customer of 2 years gets store credit after 31 days, and a customer of 1 year is rejected.
