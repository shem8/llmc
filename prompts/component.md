Module type: component.
Generate one React function component written as `export function Name(props)`, destructuring exactly the props in the contract with an inline props type.
Render only what the specification describes. Use the `styles` object of the imported CSS Module for class names, and only the classes its contract lists. Give an element that none of them fits no `className`.
Write one class as `className={styles.name}`.
Write several classes as `className={`${styles.first} ${styles.second}`}`.
Write a class selected by a variable as `className={styles[variable]}`.
A control with visible text is named by that text. Do not give it an `aria-label`.
