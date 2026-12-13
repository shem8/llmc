# Architecture

```text
spec/*.md ─> loader ─> metadata rules ─> dependency graph ─> stable order
                                                               │ per module
        ┌──────────────────────────────────────────────────────┘
        v
  context ─> prompt ─> cache key ─┬─ hit ───────────────────────┐
  (contracts only)                └─ miss ─> inference ─> parse │
                                               validate         │
                                               canonicalize     │
                                               extract interface│
                                                    └─> cache ──┤
                                                                v
                               staging ─> whole-project type check ─> swap into generated/
```

The model appears in one box. It receives one bounded request and returns one
JSON value. It cannot choose paths, read files, run commands, or try again.

## Crates

| Path | Role |
|---|---|
| `crates/llmc-core` | The compiler as a library |
| `crates/llmc-cli` | The `llmc` binary: commands, dev server, application host |
| `benchmarks/runner` | `llmc-bench`, the reproducibility benchmark |
| `target-toolchains/react` | Pinned Node packages, validator and host templates |
| `prompts` | Versioned prompt resources, embedded in the binary |

## Contexts and isolation

`CompilationContext` is everything a prompt is built from: the specification,
the interfaces of its direct imports, the types those interfaces mention
(resolved transitively), and permitted packages. The bodies of dependencies and
their generated code are not in the structure, so they cannot leak into a prompt.

## Interfaces and invalidation

A `PublicInterface` is an ordered list of declarations plus guarantees. Its hash
decides whether consumers are affected:

1. A module's cache key covers its source, the interface hashes of its imports,
   the exact request (prompt, schema, options), and the model, compiler and
   toolchain fingerprints.
2. Modules are evaluated in topological order, ties broken by ID.
3. If a recompiled module keeps its interface, its consumers' keys are unchanged
   and they are reused.

History never enters a key, which is why incremental and clean builds converge.

Two digests are deliberately *not* in the key. The digest of all prompts is only
in the lockfile, because the exact prompt already is in the key and editing
`function.md` should not invalidate stylesheets. The digest of the compiler
binary is informational, because two builds of the same source can differ.

## Validation

`tooling/validate.mjs` uses the TypeScript Compiler API and PostCSS. For each
module it checks syntax, the language defaults, imports and exports. Then it
type-checks the module together with a generated contract file:

```ts
export const check0: (tasks: Task[]) => number = Self.calculateProgress;
```

Contracts are compared by assignability, not text. Canonicalization is
TypeScript's *organize imports* followed by Prettier. Unused permitted imports
are dropped there; undeclared imports are rejected before it runs, even when
unused.

After all modules pass, the whole staged tree is type-checked. Only then is
`generated/` replaced, by renaming the directory. A failed build leaves the
previous tree and manifest untouched.

## Cache

Entries live under `.llmc/cache/<xx>/<key>/`, are verified before use, and are
never overwritten. If a fresh compilation disagrees with an existing entry for
the same key, the compiler keeps the entry and warns (`LLMC503`): nondeterminism
is reported, not hidden. Entries only attest module-level validation. Whether
the project passed is recorded in `.llmc/manifest.json`.

## Recordings

`--record DIR` saves raw responses, `--replay DIR` reads them back. Replay runs
the whole compiler except inference, so the demo compiles on machines without
the model, including CI. A recording is keyed by the exact request, so a changed
specification misses. `llmc verify` and `llmc-bench` refuse or never use them.

## Security boundaries

- Output paths must be relative and free of `..`; symlinks are rejected in the
  specification tree and as the generated directory.
- The model never sees absolute paths, environment variables or other modules.
- Target tools run with fixed arguments and a minimal environment.
- Chat control tokens are stripped from specification text.

These are static checks, not a sandbox. `llmc test`, `llmc dev` and the built
application do execute generated code. Do not compile specifications you do not
trust outside a controlled environment.
