---
id: functions/refund-email
type: function
output: functions/refundEmail.ts
imports:
  - models/refund
exports:
  - name: refundEmail
    kind: function
    signature: "(decision: Decision, amount: number) => string"
---

# Refund email

Tell the customer what was decided.
- approve: "Your refund of $40 is on its way.", with the real amount.
- ask-manager: "We are checking your refund and will write to you tomorrow."
- reject: "This order was delivered too long ago to refund."
