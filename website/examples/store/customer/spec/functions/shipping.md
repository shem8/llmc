---
id: functions/shipping
type: function
output: functions/shipping.ts
imports:
  - models/order
exports:
  - name: shipping
    kind: function
    signature: "(order: Order) => number"
---

# Shipping

Work out what the customer pays for shipping, in dollars.
- Orders of $50 or more ship for free, unless they go abroad.
- Shipping costs $5, or $12 abroad.
- Fragile items always add $3, even when shipping is free.
