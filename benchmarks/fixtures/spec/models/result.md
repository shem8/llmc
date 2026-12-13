---
id: models/result
type: model
output: models/result.ts
imports: []
exports:
  - {name: ParseResult, kind: type}
---

# Parse Result

ParseResult is a discriminated union on the property ok:
- When ok is true it has a property value of type number.
- When ok is false it has a property message of type string.
