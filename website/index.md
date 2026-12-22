# LLMC: edit the meaning, the code follows

LLMC is a compiler for plain English. You describe what your software should do, keep that description, and get the same code from it every time.

- [Playground](https://llmc.shem.dev/workspace.html): edit descriptions and compile them in the browser
- [Install LLMC](https://llmc.shem.dev/try.md)
- [Source on GitHub](https://github.com/shem8/llmc)

## Today we keep the code and lose the meaning

AI made code easy to write. But what you asked for stays behind in a chat, and the code is all the next person gets.

- **The reasons go missing.** A few months later, nobody knows why a rule is there, or whether it's safe to change.
- **Reviews outgrow people.** There's more code than anyone can read carefully. The decision that matters is somewhere inside it.
- **Small requests spread.** You ask for one thing and AI also touches what's around it. Now that needs checking too.

## Keep the words, build the code

With LLMC, the description is the source. It lives in your project, and the code is made from it. When something should change, you change the words.

Today, what you mean is left in a chat, and the code is what gets saved, edited and reviewed. With LLMC, what you mean is saved, edited and reviewed, and the code is built from the words.

## A retry policy

In most codebases this rule is a loop, two constants and maybe a comment. With LLMC, these sentences are the source, in `spec/functions/retry-delay.md`:

```markdown
Retry a failed request up to three times. Wait one second before the first retry, and double the wait each time. This gives a struggling server room to recover.

It takes the number of the retry, starting at 1, and returns how many milliseconds to wait before it, or null when no retries are left.
```

LLMC compiled it to `functions/retryDelay.ts`:

```ts
export function retryDelay(retryCount: number): number | null {
  if (retryCount < 1 || retryCount > 3) {
    return null;
  }
  return Math.pow(2, retryCount - 1) * 1000;
}
```

On the home page you can change "three" to "four" or "five", or keep the wait the same each time, and see the code LLMC compiled for each choice.

## A whole app, written the same way

The task manager in the repository is 46 descriptions: models, functions, components, pages and styles. Every file in its generated folder was written by LLMC from them: https://github.com/shem8/llmc/tree/main/examples/task-manager

## What gets better when words are the source

- **Everyone can read it.** The author, the reviewer and whoever is on call read the same sentence.
- **You review decisions.** A change reads like the decision it is: "Retry a failed request up to five times" instead of three.
- **The reason stays.** Write it next to the rule, and it's there for whoever comes next.
- **Small changes stay small.** Change one description, and only that part and what depends on it are built again.
- **Same words, same code.** However often you build it, what you tested is what you get.
- **Your tests still count.** We changed three retries to five and left the tests alone. One sentence changed one line of code, and the old test caught it: the fourth retry expected null and got 8000.

## Trust it the way you trust a compiler

You rarely read what a compiler produces. You rely on it because it behaves the same way every time, and your tests catch the rest. LLMC works the same way, with a model that runs on your own computer, so it changes only when you change it.

We built a small store from scratch five times, and all ten files came out identical every time. When we changed one sentence, one file changed. Without LLMC, the same model wrote the store again after each edit and changed three to seven of them.

LLMC is early research, measured so far on small projects and one computer. It can misread a sentence, and it will misread it the same way each time, so you can find it, fix the words and add a test. MIT license.
