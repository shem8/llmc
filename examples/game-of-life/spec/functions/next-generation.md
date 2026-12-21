# Next Generation

The rules of life. It takes a @models/grid and returns the next generation, a new grid
of the same size:
- A live cell with two or three live neighbors stays alive.
- A dead cell with exactly three live neighbors comes alive.
- Every other cell is dead in the next generation.

The neighbors of a cell are the eight cells around it. Cells beyond the edge count as
dead.
