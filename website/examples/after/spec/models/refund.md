---
id: models/refund
type: model
output: models/refund.ts
imports: []
exports:
  - name: RefundRequest
    kind: type
  - name: RefundDecision
    kind: type
---

# Refund

RefundRequest is an interface with these properties:
- amount: number, in dollars
- damaged: boolean
- daysSinceDelivery: number
- customerYears: number

RefundDecision is one of "approve", "ask-manager", "store-credit" or "reject".
