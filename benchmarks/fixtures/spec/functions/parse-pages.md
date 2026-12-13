---
id: functions/parse-pages
type: function
output: functions/parsePages.ts
imports:
  - models/result
exports:
  - name: parsePages
    kind: function
    signature: "(text: string) => ParseResult"
---

# Parse Pages

Convert user input to a page count. Ignore whitespace around the text.
- If the text consists only of decimal digits and the number is between 1 and 10000
  inclusive, succeed with the number.
- If the text consists only of decimal digits but the number is out of range, fail with
  the message "Pages must be between 1 and 10000".
- In every other case, including empty text, fail with the message "Pages must be a whole number".
