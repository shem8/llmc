# The specification language

Language version 1. One Markdown file is one module. The YAML frontmatter fixes
the compilation boundary; the body describes behavior in natural language.

```markdown
---
id: functions/calculate-progress
type: function
output: functions/calculateProgress.ts
imports:
  - models/task
exports:
  - name: calculateProgress
    kind: function
    signature: "(tasks: Task[]) => number"
---

# Calculate Task Completion Progress

Return the percentage of tasks whose status is completed.
- Return zero if the list is empty.
- Round to the nearest integer.
```

## Frontmatter

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Unique module ID, used in `imports` |
| `type` | yes | Module type, see below |
| `output` | yes | Path of the artifact inside the generated directory |
| `imports` | yes | IDs of the modules this one may use. May be empty |
| `exports` | yes | The public contract. Empty only for tests and global stylesheets |
| `guarantees` | no | Behavior that consumers may rely on. Part of the public interface |
| `allow` | no | Exceptions to the defaults. The only one is `inline-styles` |
| `externals` | no | Narrows or requests external packages. Must be a subset of `compiler.toml` |

Unknown fields are errors.

## Module types

| Type | Output | May export | External packages by default |
|---|---|---|---|
| `model` | `.ts` | types | none |
| `function` | `.ts` | functions, types | none |
| `state` | `.tsx`, `.ts` | components, functions, types | project dependencies |
| `component`, `page`, `app` | `.tsx` | components, functions, types | project dependencies |
| `style` | `.module.css`, `.css` | CSS classes, custom properties | none |
| `test` | `.test.ts`, `.test.tsx` | nothing | test dependencies |

## Exports

| `kind` | Extra fields |
|---|---|
| `type` | optional `definition`, the exact structural type |
| `function` | `signature`, a TypeScript function type |
| `component` | `props`, a map from name to type. `name?` marks an optional prop |
| `css-class` | none |
| `css-custom-property` | none; the name starts with `--` |

**Declared or inferred.** Everything except a `type` without a `definition` is
fully declared: consumers see exactly the frontmatter, whatever the generated
code looks like. The shape of an undeclared type is inferred from the generated
code with TypeScript's declaration emitter. `llmc plan` can therefore predict
consumers of declared contracts, but must report consumers of a recompiled
inferred type as `PENDING`.

Custom property *values* are private. A consumer sees `--color-primary`, not its
value, so changing a color recompiles only the stylesheet that defines it.

## Defaults

These hold unless a specification says otherwise. They are part of every prompt
([`prompts/defaults.md`](../prompts/defaults.md)), and those marked ✔ are also
enforced by the validator.

| Default | Enforced |
|---|---|
| Strict TypeScript, no `any`, no suppression comments | ✔ |
| Named exports only, and only the declared ones | ✔ |
| Imports limited to declared modules, names and packages | ✔ |
| No dynamic import, `require`, `eval` or `Function` | ✔ |
| No direct use of `fetch`, `XMLHttpRequest`, `WebSocket` or `EventSource` | ✔ |
| No inline styles; every `<button>` has an explicit `type` | ✔ |
| CSS Modules define exactly the declared classes and never leak globally | ✔ |
| A declared CSS Module is actually used | ✔ |
| Stylesheets use only custom properties from their imports | ✔ |
| Accessible controls, no mutation, no hidden global state | prompt only |

## Writing specifications that compile

The compiler does not repair output. When a module is rejected, the remedy is a
more precise specification. These habits helped most in the demonstration:

- Describe how things look, not the CSS: "a white card with a thin grey border and
  slightly rounded corners", not "1px solid border, 8px radius". The model chooses the
  values, and the theme supplies colors, spacing and sizes.
- Name classes after what they style, such as `card`, `title` or `deleteButton`. The
  compiler puts each class on the element its name describes, so component specifications
  do not mention classes. Say so when the name is not enough, such as "the sort button is
  never shown as active".
- Give exact texts for headings, labels and messages.
- Write out the empty, invalid and boundary cases.
- Name a collision before the model meets it, such as an imported function and
  an operation that share a name.
