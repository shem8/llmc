---
id: functions/loyalty
type: function
output: functions/loyalty.ts
imports:
  - models/customer
exports:
  - name: loyalty
    kind: function
    signature: "(customer: Customer) => boolean"
---

# Loyalty

Decide whether a customer is loyal.
- A customer of 3 years or more is loyal.
