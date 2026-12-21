Test @functions/next-generation. Make each starting grid with placePattern from
@functions/patterns, and check the result by drawing it with @functions/draw-grid:
- The "blinker" pattern on a 5 by 5 grid: call nextGeneration once. The whole drawing of the result is
  these five lines, joined by line breaks: "··█··", "··█··", "··█··", "·····", "·····".
- The "block" pattern on a 5 by 5 grid: call nextGeneration once. The drawing of the result is the same
  as the drawing of the starting grid.
- The "glider" pattern on a 6 by 6 grid: call nextGeneration four times in a row, each time on the
  previous result. The whole drawing of the last result is these six lines, joined by line
  breaks: "······", "······", "···█··", "····█·", "··███·", "······".
- nextGeneration leaves the grid passed in unchanged: draw the blinker grid, call
  nextGeneration on it, then draw the same blinker grid again. The two drawings are equal.
