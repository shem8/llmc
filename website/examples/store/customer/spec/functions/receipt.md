---
id: functions/receipt
type: function
output: functions/receipt.ts
imports:
  - models/customer
  - models/order
  - functions/order-total
exports:
  - name: receipt
    kind: function
    signature: "(customer: Customer, order: Order) => string"
---

# Receipt

Return one line of text for the receipt.
- Use the form "Thank you, Ada. You paid $45.00.", with the customer's name and the final order total.
- Show the total with two decimals.
