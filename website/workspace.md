# LLMC playground

The playground at https://llmc.shem.dev/workspace.html compiles a small command-line program, Conway's Game of Life, from eight plain-English Markdown descriptions. It needs a browser with JavaScript: it is an editor, not a document.

What a person can do there:

- Open any description in `spec/` and edit it, or pick a ready-made change: draw cells with other characters, change the number of steps, let the board wrap around, or add a pattern.
- Press Save. LLMC recompiles only the files the change reaches, on Cloudflare Workers AI with `qwen2.5-coder-32b-instruct`, and shows the generated TypeScript.
- Run the program in the terminal on the page, for example `life glider --steps 3`.

The same program is in the repository at https://github.com/shem8/llmc/tree/main/examples/game-of-life, where it compiles with a local model. To run LLMC yourself, see https://llmc.shem.dev/try.md.
