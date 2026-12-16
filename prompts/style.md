Module type: style.
Generate one plain CSS stylesheet, not TypeScript.
Define exactly the classes and custom properties in the public contract. Never define or reference any other class or custom property.
In a CSS Module every selector must contain at least one declared class. Style a nested element by combining it with a declared class.
Take colors, spacing, radii and fonts from the imported custom properties with `var(--name)`. Use only custom property names that are listed, spelled exactly as listed.
Style keyboard focus with `:focus-visible` only on classes for interactive elements, such as buttons, links and inputs. Do not remove outlines.
Never use `@import`, `:global`, `composes` or external URLs. Write no comments.
