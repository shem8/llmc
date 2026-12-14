---
id: functions/refund-policy
type: function
output: functions/refundPolicy.ts
imports:
  - models/refund
exports:
  - name: refundPolicy
    kind: function
    signature: "(refund: Refund) => Decision"
---

# Refund policy

Decide what happens when a customer asks for their money back.
- If the item arrived damaged, always approve.
- If it was delivered more than 30 days ago, reject.
- If the refund is over $500, ask a manager.
- Otherwise, approve.
