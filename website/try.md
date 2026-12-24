# Install LLMC

LLMC turns Markdown descriptions into TypeScript: a React app or a command-line program. Start with a recorded run that needs no model. Then compile with a local one and change a sentence yourself.

## What you need

- To start: [Node.js 22](https://nodejs.org) and [pnpm](https://pnpm.io/installation), on macOS or Linux.
- To compile your own words: [Ollama](https://ollama.com/download) and a 9 GB model. We use a 32 GB Mac with an M1 Pro.

## Install it

This installs the `llmc` command, gets the examples, and installs the pinned TypeScript, React and Vite it checks your code with.

```bash
npm install --global llmc-cli
git clone https://github.com/shem8/llmc.git
cd llmc
pnpm install --frozen-lockfile --dir target-toolchains/react
```

On another system, install [Rust](https://rustup.rs) and run `cargo install --path crates/llmc-cli` in the clone instead of the first line.

## Run it without a model

The retry policy comes with recorded model answers. Everything else is real: LLMC checks the code, builds it and runs its tests.

```bash
llmc -p examples/retry-policy --replay examples/retry-policy/recordings test
```

```text
5 compiled, 0 reused, 0 failed, 0 skipped
tree sha256:1d9e0e96178c…

✓ should return 1000 ms for the first retry
✓ should return 4000 ms for the third retry
✓ should return null for the fourth retry
```

## Compile it with a local model

Now the model on your computer writes the code. It took us about a minute and a half for five files. Open the address it prints. The page updates when you save a description.

```bash
ollama pull qwen2.5-coder:14b
llmc -p examples/retry-policy dev
```

## Change one sentence

Open `spec/functions/retry-delay.md` in the example and change "three" to "five". Then ask what would be compiled, and run the tests.

```bash
llmc -p examples/retry-policy plan
```

```text
RECOMPILE  functions/retry-delay  specification changed
REUSE      styles/theme
REUSE      styles/global
REUSE      app
REUSE      tests/retry-delay
```

```bash
llmc -p examples/retry-policy test
```

The last test still says the fourth retry gives up, so it fails with "expected 8000 to be null". That's your cue: either the change or the test is wrong.

## Start your own

A new project is one page and two stylesheets. Edit `my-app/spec/app.md` and save.

```bash
llmc -p my-app init
pnpm install --frozen-lockfile --dir my-app/toolchain
llmc -p my-app lock
llmc -p my-app dev
```

## What you write

One Markdown file for each file of code, in plain English. This one is `spec/functions/retry-delay.md`:

```markdown
Retry a failed request up to three times. Wait one second before the first retry, and double the wait each time. This gives a struggling server room to recover.

It takes the number of the retry, starting at 1, and returns how many milliseconds to wait before it, or null when no retries are left.
```

- **Where it is.** The folder and the file name give the file it becomes, `functions/retryDelay.ts`, and the function it exports, `retryDelay`.
- **Other files.** A file that uses another names it with `@`, such as `@functions/retry-delay` in the app's description. This is how LLMC knows what a change reaches.
- **The English.** What it should do, what it takes and what it returns. Be as precise as you'd be with a colleague.

The full guide is the [specification language](https://raw.githubusercontent.com/shem8/llmc/main/docs/language.md).

## Commands

| Command | What it does |
|---|---|
| `llmc dev` | Compile, serve the app and recompile when you save |
| `llmc plan` | Show what would be compiled, and why |
| `llmc test` | Compile, then run the tests |
| `llmc build` | Compile, then build the app for production |
| `llmc check` | Check your descriptions without using a model |
| `llmc inspect ID` | Show the exact prompt and settings behind one file |
| `llmc verify --runs 5` | Build five times from scratch and compare every file |

## Let an AI agent help

A coding agent can write the descriptions and run the commands for you. The skill teaches it how to change an LLMC project. The MCP server answers its questions about error codes, the documentation and the commands for a task. It runs nothing.

```bash
npx skills add shem8/llmc
claude mcp add --transport http llmc https://llmc-api.shem.dev/mcp
```

Other agents take `https://llmc-api.shem.dev/mcp` as a Streamable HTTP MCP server.

## Good to know

- **It writes TypeScript**: a React app, or a command-line program. The finished program is ordinary code with no AI in it.
- **A file takes 10 to 85 seconds** on our M1 Pro, and only files that changed are compiled. Undoing a change is instant.
- **Some descriptions need a second try.** In our benchmark 17 of 19 files were right the first time. LLMC checks types and contracts, and tests should check the rest.
- **Sameness was measured on one computer.** The same words, model and runtime gave the same code in every run. Other hardware may give a different result. See the [measurements](https://github.com/shem8/llmc/blob/main/docs/benchmark-results.md).
