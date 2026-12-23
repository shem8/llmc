---
name: llmc
description: Write and change software as plain-English Markdown specifications that LLMC compiles to TypeScript (a React app or a command-line program). Use when a project has an LLMC compiler.toml and spec/ folder, or when someone wants their software's description kept as the source.
---

# Working in an LLMC project

LLMC compiles one Markdown description per file of code into TypeScript. The descriptions in `spec/` are the source. `generated/` is output: never edit it, because the next compile rewrites it. Source and documentation: https://github.com/shem8/llmc

## Recognize a project

A project has `compiler.toml`, `compiler.lock`, `spec/` and `generated/`. Under `[target]` in `compiler.toml`, `framework = "react"` makes a web app and `framework = "node"` makes a command-line program.

## Change the software

1. Find the spec that describes the behavior. Its path gives the output: `spec/functions/filter-tasks.md` becomes `generated/functions/filterTasks.ts`.
2. Edit the English. Keep each paragraph and list item on one line.
3. Run `llmc -p PROJECT check`. It needs no model and catches bad mentions, metadata and graph errors.
4. Run `llmc -p PROJECT plan` to see which modules will compile and why.
5. Run `llmc -p PROJECT test` (or `build`). Only the changed modules and what depends on them compile.
6. If a module is rejected or a test fails, read the error, make that spec more precise, and compile again. Change a test spec only when the test is what's wrong. Every error code, such as `LLMC104`, is explained with its fix in https://raw.githubusercontent.com/shem8/llmc/main/docs/diagnostics.md.

Compiling needs the model in `compiler.toml`, usually Ollama with `qwen2.5-coder:14b`. Each file takes 10 to 85 seconds on an M1 Pro.

## Write a spec

- The folder gives the kind: `models/`, `functions/`, `state/`, `components/`, `pages/`, `styles/`, `tests/`, and `app.md`.
- Use another module by mentioning it with `@` and its ID where the text uses it: "Each item contains a @components/task-card." The ID is the path in `spec/` without `.md`.
- The file name gives the default export (`filter-tasks.md` exports `filterTasks`). To name exports yourself, start a line or a top-level bullet with the name in code font: "`placePattern` takes a pattern name and a size…".
- Stylesheet classes and theme properties are one bullet each: "- `card`: a white panel with a thin grey border."
- Say what a function takes and returns, and what a component receives and reports. Don't write props or types.
- Describe how things look, not the CSS values. The theme supplies colors and sizes.
- Give exact texts for headings, labels, messages and output. Write out the empty, invalid and boundary cases.
- Tests are specs too: "Test @functions/retry-delay: the first retry waits 1000 ms…"
- A header between `---` lines is optional, for exact contracts (`exports` with a signature) or `guarantees`.

The full language: https://raw.githubusercontent.com/shem8/llmc/main/docs/language.md

## Commands

| Command | What it does |
|---|---|
| `llmc -p P check` | Validate the specs without a model |
| `llmc -p P plan` | Show what would be compiled, and why |
| `llmc -p P test` | Compile, then run the tests |
| `llmc -p P build` | Compile, then build for production |
| `llmc -p P dev` | Compile, serve, and recompile on save |
| `llmc -p P inspect ID` | Show the exact prompt and settings of one module |
| `llmc -p P init` | Create a new project |

Questions about LLMC, its documentation and error codes are also answered by a read-only MCP server at https://llmc-api.shem.dev/mcp.
