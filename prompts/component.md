Module type: component.
Generate one React function component written as `export function Name(props)`, destructuring exactly the props in the contract with an inline props type.
Render only what the specification describes. Use the `styles` object of the imported CSS Module for class names, and only the classes its contract lists. Give an element that none of them fits no `className`.
Put each class of the imported CSS Module on the element its name describes. Add a class named for a state, such as `completed` or `active`, only to an element that the specification says is shown in that state, and only while it is. Choose a class named after a prop value, such as a variant, with that value.
Write one class as `className={styles.name}`.
Write several classes as `className={`${styles.first} ${styles.second}`}`.
Write a class selected by a variable as `className={styles[variable]}`.
A control with visible text is named by that text. Do not give it an `aria-label`.
