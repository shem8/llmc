import { describe, expect, it } from "vitest";
import { drawGrid } from "../functions/drawGrid";

describe("drawGrid", () => {
  it("draws a grid with live cells at specified positions", () => {
    const grid: boolean[][] = [
      [true, false, false],
      [false, false, true],
    ];
    const expectedOutput = "█··\n··█";
    expect(drawGrid(grid)).toBe(expectedOutput);
  });
});
