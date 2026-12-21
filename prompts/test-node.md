Module type: test.
Generate one Vitest test file. Always start with `import { describe, expect, it } from "vitest";`, even if a name is unused.
Use only standard Vitest matchers such as `toBe`, `toEqual` and `toContain`.
Test the program by calling `main` with the arguments as an array of strings and checking the returned text.
Write expected multi-line text by joining its lines with "\n", one line per array element.
When the specification gives cells or positions as lists, build each value from its list with a small helper in the test, such as one that takes a size and the live cells, instead of writing every element out by hand.
When a function can return null, check the result before using it, and fail the test with a clear message if it is null.
Test exactly the listed cases through the public contract. Build complete fixture values that satisfy their types.
