# Diagnostics

Every error and warning LLMC prints has a code, such as `error[LLMC104]`. The first digit
says where the problem was found.

| Codes | Found in |
|---|---|
| LLMC0xx | `compiler.toml`, the specification headers and the dependency graph |
| LLMC1xx | generated code: syntax, the language defaults and imports |
| LLMC2xx | generated code: the public contracts and the type checker |
| LLMC3xx | the model's own answer: it reported a problem with the specification |
| LLMC4xx | the connection to the model |
| LLMC5xx | the lockfile, the cache and the target toolchain |

LLMC asks the model once per module and never repairs its output. When generated code is
rejected (LLMC1xx and LLMC2xx), the fix is a more precise specification: say which module,
type or function to use, give exact texts, and write out the cases. Do not edit files in
`generated/`; the next build replaces them. `llmc check` finds LLMC0xx problems without
calling the model, and `llmc plan` shows which modules a change will compile again.

## Configuration, headers and the graph

| Code | Meaning | What to do |
|---|---|---|
| LLMC001 | `compiler.toml` is missing or invalid, a path in it leaves the project, or `llmc init` found an existing one. | Run `llmc init`, pass `-p <dir>`, or fix the key the message names. |
| LLMC002 | A specification header or module ID is invalid, the specification directory has no `.md` files, or one module is mentioned twice as an import. | Fix the header the message points to. Most files need no header. |
| LLMC003 | Two specifications declare the same module ID. | Rename or move one of them. |
| LLMC004 | Two modules write the same output file. Paths that differ only by case count as the same. | Give one of them another name or `output`. |
| LLMC005 | A mention such as `@models/task` names a module that does not exist, or `--module` names an unknown ID. | Use the suggested name, or create the module. |
| LLMC006 | Modules import each other in a circle. | Move what both sides share into a module both can import. |
| LLMC007 | A path would leave the generated directory, or a symbolic link is in the specification tree or at an output. | Keep outputs inside `generated/`, and replace links with files. |
| LLMC008 | An output file has the wrong extension for its module type. | Use `.ts`, `.tsx` or `.module.css` as the type requires. |
| LLMC009 | A module's contract is invalid: it exports nothing, declares an export twice or with the wrong kind or name, imports a test or the app, or a command-line project has components, pages, state or styles. | Fix the export lines the message names. See [Exports](language.md#exports). |

## Generated code: syntax, defaults and imports

| Code | Meaning | What to do |
|---|---|---|
| LLMC101 | The generated code or stylesheet does not parse. | Compile again with a larger model, or split the module. |
| LLMC102 | The code uses something the defaults forbid: `any`, a suppression comment, `eval`, `Function`, `fetch` and other network calls, or `dangerouslySetInnerHTML`. A command-line program also cannot use `console`, `process`, timers, `Date` or `Math.random`. | Describe the behavior without it. A command-line program returns the text it prints. |
| LLMC103 | The code uses a dynamic import or an inline import type. | Mention the module the code needs with `@`. |
| LLMC104 | The code imports something it may not: a file that is not a mentioned module, a name the module does not export, or a package `compiler.toml` does not allow. Stylesheets cannot import or load external resources. | Mention the module and name the type or function to use, such as "the type `StatusFilter` of @models/task-view". Add a package to `[dependencies] allowed` only if you mean to. |
| LLMC105 | A component uses inline styles. | Describe the look so a stylesheet can carry it, or add `allow: [inline-styles]` to the header when the style is computed. |
| LLMC106 | A `<button>` has no `type`. | Compile again. If it repeats, say what the button does, for example "submits the form". |

## Generated code: contracts and types

| Code | Meaning | What to do |
|---|---|---|
| LLMC201 | A declared export, class or custom property is missing from the generated module. | Say more precisely what the missing export is or does. |
| LLMC202 | The module exports something it did not declare, uses a default export or re-exports another module. | Declare the extra export, or say it stays private. |
| LLMC203 | An export has the wrong kind or does not match its declared type. | Give the export's shape in the specification. |
| LLMC204 | The TypeScript type checker failed, often where a module uses another module's export differently from how it is defined. | Read the file and line in the message, then say in the specification of the module that uses the export what it passes or receives. |
| LLMC205 | A stylesheet leaks globally, uses an unsupported at-rule, `:global` or `composes`, or uses a custom property that no imported style provides. | Mention the theme that defines the property, and describe styles per class. |
| LLMC206 | A component mentions a stylesheet but never uses it. | Remove the mention, or say which element uses which class. |

## The model's answer

| Code | Meaning | What to do |
|---|---|---|
| LLMC301 | The model answered that the specification is ambiguous. The message says what it could not decide. | Answer that question in the specification. |
| LLMC302 | The model reported another problem instead of code. | Read the message, then reword the specification. |

## The model connection

| Code | Meaning | What to do |
|---|---|---|
| LLMC401 | The model backend cannot be reached. As a warning, LLMC uses the model named in `compiler.lock`, so cached modules still build. | Start Ollama with `ollama serve`, or check `inference.base_url` and the `CLOUDFLARE_*` variables for Workers AI. |
| LLMC402 | The backend does not have the model. | Run `ollama pull <model>`, or change `inference.model`. |
| LLMC403 | The answer was cut off at the token limit. | Split the module, or raise `inference.num_predict`. |
| LLMC404 | The request does not fit the model's context. | Split the module, mention fewer modules, or raise `inference.num_ctx`. |
| LLMC405 | The answer is not in the expected format. It is kept in `.llmc/logs/rejected`. | Compile again, or use a larger model. |
| LLMC406 | The model took too long. | Raise `inference.timeout_secs`. |
| LLMC407 | The backend returned an HTTP error. | Check the backend's log. |
| LLMC408 | `--replay` has no recorded answer for this request, because the inputs changed. | Compile with a live backend, and use `--record` to save new answers. |

## Lockfile, cache and toolchain

| Code | Meaning | What to do |
|---|---|---|
| LLMC500 | A file could not be read or written. | Check the path and its permissions. |
| LLMC501 | `compiler.lock` is invalid or missing, or the model or toolchain differs from it. This is a warning unless `--locked` is given. | Run `llmc lock` to accept the current environment. |
| LLMC502 | A damaged cache entry was discarded. A warning. | Nothing; the module is compiled again. |
| LLMC503 | Identical inputs gave different code than an earlier build. A warning. | Inference is not reproducible here. Run `llmc verify`. |
| LLMC504 | The target toolchain is missing, not installed or failed. | Run `pnpm install --frozen-lockfile` in the toolchain directory, or check `target.toolchain`. |
| LLMC505 | Building or running the app failed: there must be exactly one `app` module, and Vite, Vitest or Playwright must succeed. | Read the tool's output above the error. |
| LLMC506 | `llmc inspect` needs modules that are not compiled yet, or `llmc verify` was given `--replay`. | Run `llmc compile` first, or verify with a live backend. |
