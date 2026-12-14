---
id: functions/decide-refund
type: function
output: functions/decideRefund.ts
imports:
  - models/refund
exports:
  - name: decideRefund
    kind: function
    signature: "(request: RefundRequest) => RefundDecision"
---

# Refunds

Decide what happens when a customer asks for their money back.
- If the item arrived damaged, always approve.
- If it was delivered more than 30 days ago, offer store credit to customers of 2 years or
  more, and reject everyone else.
- If the refund is over $500, ask a manager.
- Otherwise, approve.
