---
exports: [placePattern, patternNames]
---
# Patterns

The starting patterns the program knows, by name. Each is a list of live cells, given as
row and column from the pattern's top-left corner:
- glider, a small shape that travels diagonally: (0,1), (1,2), (2,0), (2,1), (2,2)
- blinker, three cells in a row that turn back and forth: (0,0), (0,1), (0,2)
- block, a square that never changes: (0,0), (0,1), (1,0), (1,1)
- beacon, two blocks that blink where they touch: (0,0), (0,1), (1,0), (2,3), (3,2), (3,3)

placePattern takes a pattern name and a size. It returns a square @models/grid of that
size with the pattern's top-left corner at row 1 and column 1, or null for a name it
does not know.

patternNames gives the names, in the order above, as a list of strings.
