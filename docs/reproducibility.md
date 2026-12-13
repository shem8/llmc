# Reproducibility

LLMC claims that identical locked inputs produce identical artifacts *on one
machine*. It measures that claim rather than assuming it.

## What is controlled

| Source of variation | Control |
|---|---|
| Sampling | Temperature 0, `top_k` 1, fixed seed |
| Chat template | Rendered by LLMC in raw mode and versioned with the prompts |
| Prompt content | Stable order; no timestamps, absolute paths, history or unrelated modules |
| Silent truncation | `truncate` and `shift` are off; hitting a limit is an error |
| Concurrent batches | One request at a time; run Ollama with `OLLAMA_NUM_PARALLEL=1` |
| Prompt prefix cache | Evicted before every request, see below |
| Formatting | Organize imports, then pinned Prettier |
| Model and runtime | Digests recorded in `compiler.lock` and part of every cache key |

**Prefix cache.** Ollama keeps the evaluated prompt of the previous request and
only evaluates the part that differs. That makes the arithmetic of one request
depend on the request before it. With `isolate_prompt_cache = true`, LLMC first
sends an unrelated one-token request, so each compilation evaluates its complete
prompt. Set it to `false` to measure the effect.

## How to measure

```bash
# Five cache-free builds of a project, every hash compared
llmc -p examples/task-manager verify --runs 5

# Fixed fixtures: first-attempt correctness and repeated requests
cargo run --release -p llmc-bench -- --experiments correctness,identical --runs 10

# Interleaved requests, model reloads and process restarts on a private server
cargo run --release -p llmc-bench -- --name extended \
  --experiments alternating,reload,restart --runs 10 --manage-port 11436

# Edits to the demo, then incremental against clean
node benchmarks/scenarios.mjs
```

`llmc verify` and `llmc-bench` report raw responses and canonical artifacts
separately, so a difference that formatting hides is still visible. They never
read the artifact cache, and `verify` refuses recorded responses.

## What is not claimed

- Equality across machines, GPU types, Ollama versions or quantizations.
- That a reproducible artifact is a correct one. Correctness is checked by
  contracts, the type checker and independently written tests.
