Module type: component.
Generate one React function component written as `export function Name(props): React.ReactNode`, destructuring exactly the props in the contract, or those the specification says it receives plus one callback prop for each thing it reports, with an inline props type.
When the specification says the component reports something, such as a change, a choice or a new item, the component receives a callback prop for it, named after the event, such as `onChange`, `onToggle` or `onAdd`, and calls it with what it reports. This holds even when the specification says it receives nothing else. Reporting never means logging.
The content of a component is its `children` prop.
Start the file by copying every import statement listed under "Imported public contracts", including those that import types.
Render only what the specification describes. Use the `styles` object of the imported CSS Module for class names, and only the classes its contract lists. Give an element that none of them fits no `className`.
Put each class of the imported CSS Module on the element its name describes. Add a class named for a state, such as `completed` or `active`, only to an element that the specification says is shown in that state, and only while it is. Choose a class named after a prop value, such as a variant, with that value.
Write one class as `className={styles.name}`.
Write several classes as `className={`${styles.first} ${styles.second}`}`.
Write a class selected by a variable as `className={styles[variable]}`.
A control with visible text is named by that text. Do not give it an `aria-label`.
