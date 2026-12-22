Conway's Game of Life in the terminal. It is used as `life PATTERN [--steps N] [--size N]`:
- PATTERN is one of the names of @functions/patterns.
- --steps is how many generations follow the start. It is 4 unless given, from 0 to 20.
- --size is the width and height of the board. It is 8 unless given, from 5 to 30.

It prints the generations one after another, starting with generation 0. Each generation comes from the one before with @functions/next-generation. A generation is the line "Generation N: A alive", where A is the number of live cells, followed by the board drawn with @functions/draw-grid. An empty line separates two generations, so with one step the text is:

```
Generation 0: A alive
BOARD

Generation 1: A alive
BOARD
```

Two newlines separate one board from the next generation's line, so there is an empty line between them. The text ends with the last board, with no newline after it.

Without a pattern it prints how to use it and the pattern names. For an unknown pattern, or a number that is missing or out of range, it says what is wrong and what to type instead.
