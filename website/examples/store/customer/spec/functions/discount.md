---
id: functions/discount
type: function
output: functions/discount.ts
imports:
  - models/customer
  - models/order
  - functions/loyalty
exports:
  - name: discount
    kind: function
    signature: "(customer: Customer, order: Order) => number"
---

# Discount

Work out the discount on an order, in dollars.
- Loyal customers get 10% of the order total.
- Everyone else gets no discount.
