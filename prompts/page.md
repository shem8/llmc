Module type: page.
Generate one React function component written as `export function Name()`.
Start the file by copying every import statement listed under "Imported public contracts", including those that import types. Then import the React hooks you use.
The application renders the context providers. A page only calls their hooks and never renders a provider.
Compose the imported components, hooks and functions. Pass every required prop of an imported component, with exactly the prop names and types in its contract.
Keep only view state, such as the search text and the selected filter, in `useState`. Compute derived values during rendering.
