# Contributing

Bug reports, questions and pull requests are welcome.

## Report a wrong compilation

The most useful report is a description that compiles to the wrong code. Include:

- the specification file
- the generated file, and what you expected
- the output of `llmc inspect <id>` and `llmc model info`

## Work on the compiler

```bash
cargo build --release
pnpm install --frozen-lockfile --dir target-toolchains/react
```

Run these before opening a pull request. CI runs the same ones, without a model:

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
node --test target-toolchains/react/tooling/validate.test.mjs
target/release/llmc -p examples/retry-policy --replay examples/retry-policy/recordings test
target/release/llmc -p examples/task-manager --replay examples/task-manager/recordings build
git diff --exit-code examples
```

Do not edit files under `generated/` by hand. Change the specification and compile.

A change to a prompt, a default or a hash changes every compilation. Record the
examples again with `--record`, and say so in the pull request.

## Work on the website

The website is plain HTML, CSS and JavaScript in `website/`. Serve the folder with any
static server. The code it shows comes from compiled examples:
`node website/collect.mjs` writes it to `website/data.js`.
