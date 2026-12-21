import { describe, expect, it } from "vitest";
import { drawGrid } from "../functions/drawGrid";
import { type Grid } from "../models/grid";

describe("drawGrid", () => {
  it("draws a 2x3 grid with live cells at (0,0) and (1,2)", () => {
    const grid: Grid = [
      [true, false, false],
      [false, false, true],
    ];
    const expectedOutput = "█··\n··█";
    expect(drawGrid(grid)).toBe(expectedOutput);
  });
});
