Module type: page.
Generate one React function component written as `export function Name(): React.ReactNode`.
Start the file by copying every import statement listed under "Imported public contracts", including those that import types. Then import the React hooks you use.
The application renders the context providers. A page only calls their hooks and never renders a provider.
Compose the imported components, hooks and functions. Pass every required prop of an imported component, with exactly the prop names and types in its contract.
Keep only view state, such as the search text and the selected filter, in `useState`. Compute derived values during rendering.
Use the `styles` object of the imported CSS Module for class names, and only the classes its contract lists. Put each class of the imported CSS Module on the element its name describes. Add a class named for a state, such as `completed` or `active`, only to an element that the specification says is shown in that state, and only while it is. Choose a class named after a prop value, such as a variant, with that value.
