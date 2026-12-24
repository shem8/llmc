# LLMC

**A compiler for plain English.** You describe what your software should do, keep
that description in your repository, and get the same code from it every time.

[Website](https://llmc.shem.dev/) · [Playground](https://llmc.shem.dev/workspace.html) · [Install](https://llmc.shem.dev/try.html) · [Language guide](docs/language.md) · [Measurements](docs/benchmark-results.md)

This is the source:

```markdown
Retry a failed request up to three times. Wait one second before the first retry, and double the wait each time. This gives a struggling server room to recover.
```

This is what it compiles to:

```ts
export function retryDelay(retryCount: number): number | null {
  if (retryCount < 1 || retryCount > 3) {
    return null;
  }
  return Math.pow(2, retryCount - 1) * 1000;
}
```

Change *three* to *five* and one file is compiled again. Everything else stays byte
for byte as it was, and your tests tell you whether the change was a good one.

- **The meaning is what you edit and review.** Reasons stay next to the rules they explain.
- **The same input gives the same code.** Five clean builds of a 42-file app were identical.
- **Only what a change reaches is rebuilt**, following a typed dependency graph.
- **The model runs on your computer**, through [Ollama](https://ollama.com).
- **The output is ordinary TypeScript**: a React app or a command-line program. The finished program contains no AI.

LLMC is early research. It has been measured on small projects and one computer.
[The results](docs/benchmark-results.md) include what does not work.

## Quick start

You need [Node.js 22](https://nodejs.org) and [pnpm](https://pnpm.io/installation).

```bash
npm install --global llmc-cli
git clone https://github.com/shem8/llmc.git
cd llmc
pnpm install --frozen-lockfile --dir target-toolchains/react
```

The npm package has builds for macOS and Linux, on arm64 and x64. On other
systems, install [Rust](https://rustup.rs) and run `cargo install --path crates/llmc-cli`
in the clone instead.

### Run it without a model

```bash
llmc -p examples/retry-policy --replay examples/retry-policy/recordings test
```

`--replay` reads recorded model answers. All other stages run normally, and the
result must equal the committed [`generated/`](examples/retry-policy/generated) tree.

### Compile with a local model

```bash
ollama pull qwen2.5-coder:14b
llmc -p examples/retry-policy dev
```

The model is a 9 GB download. Open the address `dev` prints, then edit a sentence in
`examples/retry-policy/spec/functions/retry-delay.md` and save.

### Start a project

```bash
llmc -p my-app init
pnpm install --frozen-lockfile --dir my-app/toolchain
llmc -p my-app lock
llmc -p my-app dev
```

## How it works

```text
spec/*.md ──> llmc ──> generated/*.ts, *.tsx, *.css ──> Vite ──> dist/
                │
          local model, one request per changed file
```

Each Markdown file is an English description that names the files it uses with `@`,
such as `@models/task`, and, where they don't follow from its file name, lists the names
it exports. LLMC resolves the dependency graph, asks the model to translate one file at
a time, checks that every answer exports exactly those names, shows each file the real shape of what it imports, and publishes the result
only if the whole project type-checks. [More about the architecture](docs/architecture.md).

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
| `examples/retry-policy/` | The small example above, with tests |
| `examples/task-manager/` | A larger app: 46 specifications and independent acceptance tests |
| `examples/game-of-life/` | A command-line program: Conway's Game of Life in 8 specifications |
| `benchmarks/` | Fixed fixtures, reproducibility runner, incremental scenarios |
| `docs/` | [Language](docs/language.md), [diagnostics](docs/diagnostics.md), [architecture](docs/architecture.md), [reproducibility](docs/reproducibility.md), [results](docs/benchmark-results.md) |
| `skills/llmc/` | A skill that teaches AI agents to work in an LLMC project |
| `npm/` | The npm packages that install the prebuilt binary |
| `workspace/` | The online playground, and the read-only MCP server at `https://llmc-api.shem.dev/mcp` |
| `website/` | Project website |

## Tests

```bash
cargo test
node --test target-toolchains/react/tooling/validate.test.mjs
llmc -p examples/task-manager --replay examples/task-manager/recordings test
```

The last command needs Playwright's Chromium:
`pnpm --dir target-toolchains/react exec playwright install chromium`.

See [CONTRIBUTING.md](CONTRIBUTING.md) to work on LLMC itself, and [AGENTS.md](AGENTS.md) for coding agents.

## License

[MIT](LICENSE)
