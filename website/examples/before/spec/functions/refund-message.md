---
id: functions/refund-message
type: function
output: functions/refundMessage.ts
imports:
  - models/refund
exports:
  - name: refundMessage
    kind: function
    signature: "(decision: RefundDecision, amount: number) => string"
---

# Refund message

Tell the customer what was decided.
- approve: "Your refund of $40 is on its way.", with the real amount.
- ask-manager: "We are checking your refund and will write to you tomorrow."
- reject: "This order was delivered too long ago to refund."
