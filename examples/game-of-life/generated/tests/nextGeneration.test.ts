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
    expect(drawGrid(next)).toBe("··█··\n··█··\n··█··\n·····\n·····");
  });

  it("block pattern on a 5 by 5 grid", () => {
    const grid = placePattern("block", 5);
    if (!grid) {
      throw new Error("Failed to place block pattern");
    }
    const next = nextGeneration(grid);
    expect(drawGrid(next)).toBe(drawGrid(grid));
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
    expect(drawGrid(current)).toBe("······\n······\n···█··\n····█·\n··███·\n······");
  });

  it("after nextGeneration, the drawing of the grid passed in is the same as before", () => {
    const grid = placePattern("blinker", 5);
    if (!grid) {
      throw new Error("Failed to place blinker pattern");
    }
    const originalDrawing = drawGrid(grid);
    nextGeneration(grid);
    expect(drawGrid(grid)).toBe(originalDrawing);
  });
});
