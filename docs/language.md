# The specification language

Language version 1. One Markdown file is one module. The file's place in `spec/` names
the module and the file it becomes, and the body describes it in plain English. Writing
`@` and another module's ID in the body imports that module.

```markdown
Take a list of @models/task values and return the percentage of them whose status is
completed.
- Return zero if the list is empty.
- Round to the nearest integer.
```

This is `spec/functions/calculate-progress.md`. It becomes
`generated/functions/calculateProgress.ts`, which exports `calculateProgress`.

Break lines wherever you like. As in Markdown, lines wrapped inside a paragraph or a
list item read as one line, so rewrapping text changes neither the prompt nor the hash,
and nothing is compiled again. Blank lines, list items, headings and fenced code keep
their meaning.

## Where a file goes

The folder gives the module type, and the file name gives the output and the export:

| File | Type | Output | Export, when the body names none |
|---|---|---|---|
| `models/task-view.md` | `model` | `models/taskView.ts` | the type `TaskView` |
| `functions/filter-tasks.md` | `function` | `functions/filterTasks.ts` | `filterTasks` |
| `state/task-store.md` | `state` | `state/TaskStore.tsx` | none; name them in the body |
| `components/task-card.md` | `component` | `components/TaskCard.tsx` | `TaskCard` |
| `pages/dashboard.md` | `page` | `pages/Dashboard.tsx` | `Dashboard` |
| `app.md` | `app` | `App.tsx` | `App` |
| `styles/task-card.md` | `style` | `styles/task-card.module.css`, or `styles/task-card.css` when it exports no classes | none |
| `tests/task-card.md` | `test` | `tests/TaskCard.test.tsx`, or `tests/taskCard.test.ts` when it uses no component, page or state | none |

When a file defines other names, or more than one, the body names them: a line, or a
bullet that is not nested, that starts with a name in code font declares that export.

```markdown
`placePattern` takes a pattern name and a size, and returns a grid.

`patternNames` gives the names of the patterns, as a list of strings.
```

The classes of a stylesheet and the custom properties of a theme are named the same way,
one bullet each, such as `` - `card`: a white panel with a grey border. `` A name in code
font anywhere else in a line is ordinary text.

A function, component or page with one export is written to a file named after that
export, so a `components/status-filter.md` that starts with "`StatusFilterButtons`
chooses…" gives `components/StatusFilterButtons.tsx`.

## Using other modules

Mention a module where the body uses it, with `@` and its ID. The ID of a module is its
path in `spec/` without `.md`:

```markdown
Display tasks in the given order. Each list item contains a @components/task-card.
```

Every mention imports the module it names, once, however often it appears. A mention
starts with `@app` or `@` and one of the spec folders (`models`, `functions`, `state`,
`components`, `pages`, `styles`, `tests`); other text after `@`, such as `@media`, is
ordinary text, and so is everything in code spans and code blocks. A mention of a
module that does not exist is an error. The order of the first mentions is the order of
the imports, which matters for global stylesheets: mention the theme before the styles
that use it.

A component or a page uses the stylesheet with its own name without a mention:
`components/task-list.md` uses `styles/task-list.md` if that file exists. Mention a
stylesheet only when it has a different name, as in "styled with @styles/dashboard".

## The header

A header between `---` lines is needed only for what the file's place and the body don't
give, such as an exact contract or a guarantee:

```markdown
---
guarantees: [The result is between 0 and 100.]
---
```

| Field | Meaning |
|---|---|
| `imports` | Modules to import besides those the body mentions, as a list of IDs such as `[models/task]` |
| `exports` | The names other modules can use, instead of those the body names. Needed only for exact contracts |
| `guarantees` | Behavior that consumers may rely on. Part of the public interface |
| `allow` | Exceptions to the defaults. The only one is `inline-styles` |
| `externals` | Narrows or requests external packages. Must be a subset of `compiler.toml` |
| `id`, `type`, `output` | Override what the file's place gives |

All fields are optional, and a file without any can leave out the header. Unknown fields
are errors.

## Module types

| Type | Output | May export | External packages by default |
|---|---|---|---|
| `model` | `.ts` | types | none |
| `function` | `.ts` | functions, types | none |
| `state` | `.tsx`, `.ts` | components, functions, types | project dependencies |
| `component`, `page`, `app` | `.tsx` | components, functions, types | project dependencies |
| `style` | `.module.css`, `.css` | CSS classes, custom properties | none |
| `test` | `.test.ts`, `.test.tsx` | nothing | test dependencies |

## Command-line programs

With `framework = "node"` and `styling = "none"` under `[target]` in `compiler.toml`, a
project is a command-line program instead of a web application. It has models,
functions, tests and `app.md`, which is the program: it becomes `generated/app.ts`,
exporting `main`, which takes the words typed after the program's name and returns the
text the program prints. The program has no access to files, the network, the clock or
the console, so the same input always prints the same text.

`llmc build` writes `dist/cli.mjs`, run with `node dist/cli.mjs ARGUMENTS`, and
`dist/index.html`, a terminal page that runs the same program in the browser. The
command's name in that page is `command` under `[project]`, or else the project name in
lower case with hyphens. See [examples/game-of-life](../examples/game-of-life).

## Exports

An export is a name. Its parameters, props and types come from the body: say what a
function takes and returns, and what a component receives. The compiler reads the shape
the model chose from the generated code with TypeScript's declaration emitter, and shows
it to every module that imports this one. Consumers are compiled after their imports, so
they always see the real shape.

**Exact contracts.** Where the shape must not move, give the export as an object with
a TypeScript shape. Consumers then see exactly this, and the build fails if the
generated code does not match it:

```yaml
exports:
  - name: calculateProgress
    kind: function
    signature: "(tasks: Task[]) => number"
```

| `kind` | Field with the exact shape |
|---|---|
| `type` | `definition`, the exact structural type |
| `function` | `signature`, a TypeScript function type |
| `component` | `props`, a map from name to type. `name?` marks an optional prop |
| `css-class` | none |
| `css-custom-property` | none; the name starts with `--` |

`llmc plan` can predict consumers of exact contracts, but must report consumers of a
recompiled module whose shape comes from its code as `PENDING`.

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
- Describe what a component does, not its React interface. Say what it receives, and
  what it reports to the page that uses it: "It receives a task, and reports by task ID
  when the task is toggled or deleted." The model names the props, and the files that
  use the component are compiled against the names it chose.
- Give exact texts for headings, labels and messages.
- Write out the empty, invalid and boundary cases.
- Name a collision before the model meets it, such as an imported function and
  an operation that share a name.
