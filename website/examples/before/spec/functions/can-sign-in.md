---
id: functions/can-sign-in
type: function
output: functions/canSignIn.ts
imports: []
exports:
  - name: canSignIn
    kind: function
    signature: "(wrongPasswords: number, minutesSinceLast: number) => boolean"
---

# Signing in

Decide whether someone may try their password.
- After 5 wrong passwords in a row, lock the account.
- A locked account opens again after 15 minutes.
- Otherwise, let them try.
