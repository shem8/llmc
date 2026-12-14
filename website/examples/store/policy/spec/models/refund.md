---
id: models/refund
type: model
output: models/refund.ts
imports: []
exports:
  - name: Refund
    kind: type
  - name: Decision
    kind: type
---

# Refund

Refund is an interface with these properties:
- amount: number, in dollars
- damaged: boolean
- days: number, since delivery

Decision is one of "approve", "ask-manager" or "reject".
