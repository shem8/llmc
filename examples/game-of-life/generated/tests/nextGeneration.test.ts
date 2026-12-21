import { describe, expect, it } from "vitest";
import { drawGrid } from "../functions/drawGrid";
import { nextGeneration } from "../functions/nextGeneration";
import { placePattern } from "../functions/patterns";

describe("nextGeneration", () => {
  it("blinker pattern on a 5 by 5 grid", () => {
    const grid = placePattern("blinker", 5);
    if (!grid) {
      throw new Error("Failed to place blinker pattern");
    }
    const next = nextGeneration(grid);
    const expected = ["··█··", "··█··", "··█··", "·····", "·····"];
    expect(drawGrid(next)).toEqual(expected.join("\n"));
  });

  it("block pattern on a 5 by 5 grid", () => {
    const grid = placePattern("block", 5);
    if (!grid) {
      throw new Error("Failed to place block pattern");
    }
    const next = nextGeneration(grid);
    const expected = drawGrid(grid);
    expect(drawGrid(next)).toEqual(expected);
  });

  it("glider pattern on a 6 by 6 grid", () => {
    const grid = placePattern("glider", 6);
    if (!grid) {
      throw new Error("Failed to place glider pattern");
    }
    let current = grid;
    for (let i = 0; i < 4; i++) {
      current = nextGeneration(current);
    }
    const expected = ["······", "······", "···█··", "····█·", "··███·", "······"];
    expect(drawGrid(current)).toEqual(expected.join("\n"));
  });

  it("nextGeneration leaves the grid passed in unchanged", () => {
    const grid = placePattern("blinker", 5);
    if (!grid) {
      throw new Error("Failed to place blinker pattern");
    }
    const originalDraw = drawGrid(grid);
    nextGeneration(grid);
    const unchangedDraw = drawGrid(grid);
    expect(unchangedDraw).toEqual(originalDraw);
  });
});
