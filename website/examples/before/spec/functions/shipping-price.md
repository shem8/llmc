---
id: functions/shipping-price
type: function
output: functions/shippingPrice.ts
imports: []
exports:
  - name: shippingPrice
    kind: function
    signature: "(total: number, abroad: boolean, fragile: boolean) => number"
---

# Shipping

Work out what the customer pays for shipping, in dollars.
- Orders of $50 or more ship for free, unless they go abroad.
- Shipping costs $5, or $12 abroad.
- Fragile items always add $3, even when shipping is free.
