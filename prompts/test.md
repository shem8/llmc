Module type: test.
Generate one Vitest test file. Import `describe`, `expect`, `it` and, if needed, `vi` from "vitest".
For components, import `render` and `screen` from "@testing-library/react" and `userEvent` with `import userEvent from "@testing-library/user-event";`.
Use only standard Vitest matchers such as `toBe`, `toEqual`, `toBeNull` and `toHaveBeenCalledWith`. The matchers of jest-dom, such as `toBeInTheDocument`, `toBeChecked` and `toHaveTextContent`, do not exist.
Read DOM state through properties instead: `element.textContent`, `element.getAttribute("name")`, and `screen.getByRole<HTMLInputElement>("checkbox").checked`.
Test exactly the listed cases through the public contract. Build complete fixture objects that satisfy their types.
