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

## Recording what produced a build

Every build writes `generated/llmc-build.toml`: the compiler version and prompt digest,
the model with its digest and quantization, the runtime and the machine, and every
`[inference]` setting. To compile the same files, use the same llmc version and model on
the same kind of machine, and copy the `[inference]` values into `compiler.toml`. The
comments in each `compiler.toml` say what every setting does.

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

## Hosted inference: Cloudflare Workers AI

LLMC can also compile with a model hosted on
[Workers AI](https://developers.cloudflare.com/workers-ai/). The account and
the credential come from the environment, never from `compiler.toml`:

```toml
[inference]
backend = "workers-ai"
base_url = "https://api.cloudflare.com/client/v4"
model = "@cf/qwen/qwen2.5-coder-32b-instruct"
```

```bash
export CLOUDFLARE_ACCOUNT_ID=...   # from the dashboard address
export CLOUDFLARE_API_TOKEN=...    # a token with Workers AI permission only
```

The same ChatML prompt is sent in raw mode with the same sampling settings and
output schema. A hosted model publishes no weights digest or hardware, so the
lockfile records them as unknown, and sameness has to be measured.

Measured on December 15, 2026 with `qwen2.5-coder-32b-instruct`:

| | Result |
|---|---|
| Retry example, 5 modules | All correct, tests pass, 18 s; `verify --runs 5`: 1 unique tree |
| `functions/retry-delay` | Byte-identical to the local 14B output |
| Task manager, 46 modules | 44 correct on the first attempt, about 5.5 minutes |
| Task manager, 3 cache-free compiles | 39 of the 40 compiled modules identical in all runs; one test file differed by one token in one run |
| Cost | About $0.03 for the whole task manager, under $0.001 per module |

The two task manager failures repeated in every run and were rejected by
LLMC's checks: a stylesheet selector without its leading dot, and a global
stylesheet that did not stop before the output limit.

Equality across runs is therefore close but not guaranteed on shared hosted
hardware. Where it matters, keep the artifact cache: a request that was already
answered is served from it and never reaches the model again.
