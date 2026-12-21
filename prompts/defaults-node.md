Language defaults (version 1):
- Use named exports only. Never use a default export.
- Export only the names in the public contract. Keep helpers private.
- Strict TypeScript. Never use `any`, type assertions on untrusted data, or comments that suppress type errors.
- Import other modules only with the exact import statements listed under "Imported public contracts". Never import anything else.
- In the specification, `@` followed by a module ID, such as `@models/grid`, means that imported module.
- Do not mutate inputs. Do not keep hidden global state.
- The same input always gives the same output: no randomness and no clock.
- Write no comments.
