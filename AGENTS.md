# Instructions for coding agents

LLMC compiles plain-English Markdown specifications into TypeScript. This repository is the compiler, written in Rust, with a pinned Node toolchain that checks and builds the generated code.

## Layout

- `crates/llmc-core`: the compiler library: spec parsing, the dependency graph, prompts, inference backends, the cache and validation.
- `crates/llmc-cli`: the `llmc` command.
- `prompts/`: the prompt resources. They are part of every request, so changing one changes the request hash of every module.
- `target-toolchains/react/`: pinned TypeScript, React and Vite, the validator (`tooling/validate.mjs`) and the host templates.
- `examples/`: `retry-policy`, `task-manager` and `game-of-life`. Each has `spec/` (the source), `generated/` (compiler output, committed) and `recordings/` (recorded model answers for replay).
- `docs/`: the language guide, architecture, reproducibility and measurements.
- `website/`: the site at https://llmc.shem.dev, static files on GitHub Pages.
- `workspace/`: the playground's Cloudflare Worker and container.

## Build and check

```bash
cargo build --release
pnpm install --frozen-lockfile --dir target-toolchains/react
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
node --test target-toolchains/react/tooling/validate.test.mjs
target/release/llmc -p examples/retry-policy --replay examples/retry-policy/recordings test
target/release/llmc -p examples/game-of-life --replay examples/game-of-life/recordings test
target/release/llmc -p examples/task-manager --replay examples/task-manager/recordings build
git diff --exit-code examples
```

CI runs these without a model. A replay must reproduce the committed `generated/` tree exactly.

## Rules

- Never edit files in `examples/*/generated/`. Change the spec and compile.
- A change to a spec, a prompt, the validator or the request format changes request hashes, so the recordings no longer match. Record them again with a model, for example `llmc -p examples/retry-policy --record examples/retry-policy/recordings test` with Ollama and `qwen2.5-coder:14b`, then remove the recordings no module uses.
- When a generated module is wrong or rejected, make its specification more precise. The compiler does not repair output.
- Keep each paragraph and list item of a spec on one line. Where lines wrap does not change the compiled code.
- How to write specifications: `docs/language.md`.
