Module type: test.
Generate one Vitest test file. Always start with `import { describe, expect, it, vi } from "vitest";`, even if a name is unused.
For components, import `render` and `screen` from "@testing-library/react" and `userEvent` with `import userEvent from "@testing-library/user-event";`. `userEvent` methods return promises: make such a test `async` and `await` every call.
Use only standard Vitest matchers such as `toBe`, `toEqual`, `toBeNull` and `toHaveBeenCalledWith`. The matchers of jest-dom, such as `toBeInTheDocument`, `toBeChecked` and `toHaveTextContent`, do not exist.
Read text with `element.textContent` and attributes with `element.getAttribute("name")`.
Queries return `HTMLElement`, which has no `checked` or `value`. Read them with a cast: `(screen.getByRole("checkbox") as HTMLInputElement).checked`.
Test exactly the listed cases through the public contract. Build complete fixture objects that satisfy their types.
