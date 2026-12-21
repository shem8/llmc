import { describe, expect, it } from "vitest";
import { drawGrid } from "../functions/drawGrid";
import { nextGeneration } from "../functions/nextGeneration";
import { placePattern } from "../functions/patterns";

describe("nextGeneration", () => {
  it("blinker pattern on a 5 by 5 grid", () => {
    const grid = placePattern("blinker", 5) as boolean[][];
    const next = nextGeneration(grid);
    const expected = ["··█··", "··█··", "··█··", "·····", "·····"];
    expect(drawGrid(next)).toEqual(expected.join("\n"));
  });

  it("block pattern on a 5 by 5 grid", () => {
    const grid = placePattern("block", 5) as boolean[][];
    const next = nextGeneration(grid);
    const expected = drawGrid(grid);
    expect(drawGrid(next)).toEqual(expected);
  });

  it("glider pattern on a 6 by 6 grid", () => {
    const grid = placePattern("glider", 6) as boolean[][];
    let current = grid;
    for (let i = 0; i < 4; i++) {
      current = nextGeneration(current);
    }
    const expected = ["······", "······", "···█··", "····█·", "··███·", "······"];
    expect(drawGrid(current)).toEqual(expected.join("\n"));
  });

  it("after nextGeneration, the drawing of the grid passed in is the same as before", () => {
    const grid = placePattern("blinker", 5) as boolean[][];
    const originalDrawing = drawGrid(grid);
    nextGeneration(grid);
    expect(drawGrid(grid)).toEqual(originalDrawing);
  });
});
