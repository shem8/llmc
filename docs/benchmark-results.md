# Benchmark results

Measured on 13 and 14 December 2026. Raw data is in
[`benchmarks/results`](../benchmarks/results).

| | |
|---|---|
| Machine | Apple M1 Pro, 32 GB, macOS |
| Model | `qwen2.5-coder:14b`, Q4_K_M |
| Runtime | Ollama 0.20.2, one request at a time |
| Sampling | Temperature 0, `top_k` 1, seed 42 |

**The run counts are lower than the specification asks for.** It suggests up to
100 generations per fixture. At 10 to 85 seconds per module, that would take
days on this machine. The counts below are what was actually run. They show that
no variation appeared; they cannot rule out a rare one.

## Summary

- Repeated compilation was identical in every measurement.
- Incremental compilation ended in the same tree as a clean build.
- First-attempt correctness was good but not complete: 17 of 19 fixtures.
- A change to a shared model broke modules whose specifications were unchanged.

## Reproducibility

### Clean builds

`llmc verify --runs 5` compiled the 42-module demo five times without a cache:
210 requests. Every raw response and every artifact had one hash, and all five
trees equal the committed one (`sha256:4d8663510966…`). One build takes about
22 minutes.

### Repeated requests

Each cell is *distinct raw responses / distinct artifacts*.

| Fixture | Back to back ×10 | Interleaved ×5 | Model reloaded ×5 | Ollama restarted ×5 | Mean time |
|---|---|---|---|---|---|
| `models/book` | 1 / 1 | | | | 13.3 s |
| `functions/parse-pages` | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 | 24.6 s |
| `styles/book-row` | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 | 22.5 s |
| `state/library` | 1 / 1 | | | | 54.1 s |
| `components/add-book` | 1 / rejected | 1 / rejected | 1 / rejected | 1 / rejected | 66.6 s |

`components/add-book` is invalid, and it is invalid in the same way every time.
Reproducibility repeats mistakes as faithfully as correct answers.

### Without prompt cache isolation

LLMC clears Ollama's prompt prefix cache before every request. The same three
modules were also measured with that turned off, five times back to back and
five times interleaved. All answers were still identical, and equal to the
isolated ones. Identical back-to-back requests were 5 to 6 seconds faster.

So this data does not show that isolation is necessary. It stays on because
three modules are too few to conclude that it is not.

## Incremental compilation

`benchmarks/scenarios.mjs` edits a copy of the demo step by step and checks which
modules are sent to the model.

| Edit | Modules sent |
|---|---|
| None | 0 of 42 |
| Button color | 1 |
| Task card radius | 1 |
| Internal layout of a component | 1 |
| Internal behavior of a function | 1 |
| Undo an earlier edit | 0, from the cache |
| New required component prop | 2 |
| Renamed export | 2 |
| New page | 2 of 43 |
| Delete a module that is still imported | Rejected with `LLMC005` |
| Delete the module and its import | 0 |
| New required property on `Task` | 13, of which 2 were rejected |
| The same, after clarifying two specifications | 6 |

After all twelve edits, the tree equals a cache-free clean build of the same
sources.

### The change that failed

Adding `priority` to `Task` recompiles every module that sees `Task`. Two of
them came back wrong, so nothing was published and four dependents were skipped:

- `functions/sort-tasks` imported `SortDirection` from the wrong module. Its
  specification had not changed, and the prompt stated the correct import.
- `components/task-card` omitted `type="button"` from a button.

More explicit wording in both specifications fixed it. The validators caught
both mistakes, but the author still had to reword a specification unrelated to
the edit. This is the main practical weakness found.

## Correctness

### First attempts

The fixtures are 20 specifications that were never adjusted for the model.

| Result | Count |
|---|---|
| Accepted | 17 |
| Rejected | 2 |
| Skipped, because a dependency was rejected | 1 |

- `components/add-book`: imported a stylesheet it did not declare (`LLMC104`).
- `tests/rating`: used `vi` without importing it (`LLMC204`).

`benchmarks/checks.mjs` runs checks written separately from the generated code.
All 10 accepted modules that have such a check behave correctly.

### The demo

The demo passes 47 unit tests and 40 browser tests, with no manual edits to
generated code. Unlike the fixtures, its specifications *were* reworded during
development until the output was right, so it is not evidence of first-attempt
quality.

These problems passed the type checker and were found another way:

- A misplaced `$` left every button unstyled. All browser tests passed at the
  time. A validator and a browser test now cover it.
- Newest and oldest sorting were swapped. An acceptance test found it.
- The empty-state text ran together on one line and the statistics progress bar
  was squashed. Only looking at the page showed it. Browser tests now cover both.
- The check for saved tasks combined `&&` and `||` wrongly and accepted a damaged
  completed task. It was found by reading the code. The check is now a module of
  its own, with tests that damage each field.

## Compile time of one edit

A module is always written in full, so the length of the *generated* file decides
how long an edit takes. Writing runs at about 10 tokens per second here; reading
the prompt runs at about 100. On 14 December the three largest application
modules were therefore split into seven, which makes 46 modules. The measurements
above were made before that, with 42.

| Edit | Before | After |
|---|---|---|
| Dashboard heading or progress | 76 s | 24 s |
| Empty-state messages | 76 s | 33 s |
| Status filter buttons | 68 s | 44 s |
| Validation of saved tasks | 84 s | 33 s |
| Composition of the dashboard | 76 s | 68 s |

All seven were accepted on the first attempt. The edits in
`benchmarks/scenarios.mjs` were adapted to the new modules but have not been run
again.

## A smaller model

`qwen2.5-coder:7b` takes about half the time and makes more mistakes:

| First attempts | 14B | 7B |
|---|---|---|
| Fixtures, not tuned for either model | 17 of 19 accepted | 14 of 18 accepted |
| Demo, reworded for the 14B model | 46 of 46 accepted | 28 of 35 accepted, 11 skipped |

Most rejections were a type that was used but not imported, or a button without
`type`. The 7B build of the demo produced no application. The accepted modules
were not checked for correct behavior.

## Limitations

- One machine, one model, one Ollama version, two small projects.
- The specifications are technical. They name props, classes and edge cases.
- Nothing validates that a specification is clear, or that the output matches it
  beyond contracts, types and the tests someone writes.
- The GPU kernels, Metal and macOS versions are not part of the cache key.
- There are no source maps from sentences to code.

## Recommendations

1. Commit recordings, or the generated code, and compile in CI with `--replay`.
   Do not expect another machine to reproduce the model's answer.
2. Keep independent tests next to specifications. Type checking is not enough.
3. Investigate reusing a module's previous artifact when a dependency changes
   in a way that still type-checks. It would avoid most regressions like the
   `Task` one, at the cost of output that depends on history.
4. Repeat the measurements on other hardware and with 100 runs before making a
   stronger claim.

## Run it again

See [how to measure](reproducibility.md#how-to-measure). Start Ollama with
`OLLAMA_NUM_PARALLEL=1`.
