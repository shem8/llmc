import { describe, expect, it } from "vitest";
import { drawGrid } from "../functions/drawGrid";
import { type Grid } from "../models/grid";

describe("drawGrid", () => {
  it("draws a grid with live cells at specified positions", () => {
    const grid: Grid = [
      [true, false, false],
      [false, false, true],
    ];
    const expectedOutput = "█··\n··█";
    const result = drawGrid(grid);
    expect(result).toBe(expectedOutput);
  });
});
