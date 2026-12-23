# llmc-cli

LLMC compiles plain-English Markdown specifications into TypeScript: a React app or a
command-line program. Each Markdown file describes one source file. The same text,
model and settings give the same code, and only changed files are compiled again.

This package installs the prebuilt `llmc` binary for macOS or Linux, on arm64 or x64.

```bash
npm install --global llmc-cli
llmc --version
```

Or run it without installing:

```bash
npx llmc-cli --help
```

## Start a project

You need [Node.js 22](https://nodejs.org), [pnpm](https://pnpm.io/installation) and a
model: [Ollama](https://ollama.com) with `qwen2.5-coder:14b`, or Cloudflare Workers AI.

```bash
llmc -p my-app init
pnpm install --frozen-lockfile --dir my-app/toolchain
llmc -p my-app lock
llmc -p my-app dev
```

## Links

- Website and live playground: https://llmc.shem.dev
- Source, documentation and examples: https://github.com/shem8/llmc
- Error codes: https://github.com/shem8/llmc/blob/main/docs/diagnostics.md
- For AI agents: https://llmc.shem.dev/llms.txt
