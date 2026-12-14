---
id: functions/order-total
type: function
output: functions/orderTotal.ts
imports:
  - models/customer
  - models/order
  - functions/shipping
  - functions/discount
exports:
  - name: orderTotal
    kind: function
    signature: "(customer: Customer, order: Order) => number"
---

# Order total

Work out what the customer pays, in dollars.
- Add shipping to the order total and subtract the discount.
