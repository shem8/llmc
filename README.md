# LLMC

An experimental compiler whose source language is natural language.

You maintain Markdown specifications with typed contracts. LLMC, written in
Rust, resolves the dependency graph, asks a local language model to translate
one module at a time, checks each result against its contract, and publishes a
TypeScript, React and CSS application. The finished application contains no AI
and needs none to run.

```text
spec/*.md ──> llmc (Rust) ──> generated/*.ts, *.tsx, *.css ──> Vite ──> dist/
                  │
            local model, one request per changed module
```

This is a proof of concept. [docs/benchmark-results.md](docs/benchmark-results.md)
has the measurements, including what does not work.

## Try the demo without a model

Requires Rust (rustup picks the pinned version), Node.js 22 and pnpm.

```bash
cargo build --release
pnpm install --frozen-lockfile --dir target-toolchains/react
target/release/llmc -p examples/task-manager --replay examples/task-manager/recordings build
```

`--replay` reads recorded model responses instead of running a model. All other
compiler stages run normally, and the result must equal the committed
[`generated/`](examples/task-manager/generated) tree. To use the app, run the
same command with `dev` in place of `build`.

## Compile with a model

```bash
ollama pull qwen2.5-coder:14b
OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_LOADED_MODELS=1 ollama serve
target/release/llmc -p examples/task-manager compile --clean --no-cache
```

The specification suggests `qwen2.5-coder:7b`. Everything here was developed and
measured with the 14B model. The model is a setting in `compiler.toml`.

## Start a project

```bash
cargo install --path crates/llmc-cli
llmc -p my-app init --target react
pnpm install --frozen-lockfile --dir my-app/toolchain
llmc -p my-app lock
llmc -p my-app dev
```

Edit a file in `my-app/spec/` and save. LLMC recompiles the affected modules and the open page updates.

## Commands

| Command | Purpose |
|---|---|
| `llmc init` | Create a project |
| `llmc check` | Validate metadata, contracts and the graph, without a model |
| `llmc plan` | Show what would be compiled, and why |
| `llmc compile [--module ID] [--clean] [--no-cache]` | Compile specifications |
| `llmc build` / `llmc dev` / `llmc test` | Compile, then build, serve or test |
| `llmc inspect ID` | Show the exact prompt, options and hashes of a module |
| `llmc verify --runs N` | Compile N times without cache and compare every hash |
| `llmc graph --format dot\|json` | Export the dependency graph |
| `llmc lock` / `llmc model info` | Record or show the model and toolchain |
| `llmc clean [--cache]` | Remove generated files |

Global options: `--project DIR`, `--locked`, `--base-url URL`, `--record DIR`, `--replay DIR`.

## Repository

| Path | Contents |
|---|---|
| `crates/llmc-core`, `crates/llmc-cli` | Compiler library and command line |
| `prompts/` | Versioned prompt resources |
| `target-toolchains/react/` | Pinned Node packages, validator, host templates |
| `examples/task-manager/` | Demo: 42 specifications and independent acceptance tests |
| `benchmarks/` | Fixed fixtures, reproducibility runner, incremental scenarios |
| `docs/` | [Language](docs/language.md), [architecture](docs/architecture.md), [reproducibility](docs/reproducibility.md), [results](docs/benchmark-results.md) |
| `website/` | Project website |

## Tests

```bash
cargo test
node --test target-toolchains/react/tooling/validate.test.mjs
target/release/llmc -p examples/task-manager --replay examples/task-manager/recordings test
```

The last command needs Playwright's Chromium:
`pnpm --dir target-toolchains/react exec playwright install chromium`.
