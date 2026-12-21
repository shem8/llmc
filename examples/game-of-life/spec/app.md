# Life

Conway's Game of Life in the terminal. It is used as `life PATTERN [--steps N] [--size N]`:
- PATTERN is one of the names of @functions/patterns.
- --steps is how many generations follow the start. It is 4 unless given, from 0 to 20.
- --size is the width and height of the board. It is 8 unless given, from 5 to 30.

For each generation, starting with generation 0, it prints the line
"Generation N: A alive", where A is the number of live cells, and then the board, drawn
with @functions/draw-grid. A blank line separates the generations, with
none after the last one. Each generation comes
from the one before with @functions/next-generation.

Without a pattern it prints how to use it and the pattern names. For an unknown pattern,
or a number that is missing or out of range, it says what is wrong and what to type
instead.
