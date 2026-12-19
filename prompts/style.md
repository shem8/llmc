Module type: style.
Generate one plain CSS stylesheet, not TypeScript.
Define exactly the classes and custom properties in the public contract. Never define or reference any other class or custom property.
In a CSS Module every selector must contain at least one declared class. Style an element that has no class of its own through a declared class around it, such as `.bar > :first-child`.
A global stylesheet, which exports no classes, styles elements directly, such as `*`, `body` and `main`.
The specification describes how things look in plain words. Write only the rules needed for what it describes, with values a careful designer would choose. Do not style elements, states or effects that it does not mention.
Where an imported custom property fits a color, spacing, radius or font, use it with `var(--name)`. Otherwise write the value itself. Only the listed custom properties exist: use their names exactly as listed and never make up another.
Style a class named for a state, such as `completed` or `active`, by combining it with the class of the element it applies to, such as `.option.active`.
Let flex and grid children shrink with `min-width: 0` where long text could otherwise widen the layout, and let long words wrap.
When the specification describes a native progress element, remove its appearance and write separate rules for `::-webkit-progress-bar`, `::-webkit-progress-value` and `::-moz-progress-bar`.
When the specification asks for a focus ring, style it with `:focus-visible`. Never remove outlines.
Never use `@import`, `:global`, `composes` or external URLs. Write no comments.
