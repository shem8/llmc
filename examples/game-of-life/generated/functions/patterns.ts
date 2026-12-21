import { type Grid } from "../models/grid";

export function placePattern(patternName: string, size: number): Grid | null {
  const patterns: { [key: string]: [number, number][] } = {
    glider: [
      [0, 1],
      [1, 2],
      [2, 0],
      [2, 1],
      [2, 2],
    ],
    blinker: [
      [0, 0],
      [0, 1],
      [0, 2],
    ],
    block: [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
    beacon: [
      [0, 0],
      [0, 1],
      [1, 0],
      [2, 3],
      [3, 2],
      [3, 3],
    ],
  };

  const pattern = patterns[patternName];
  if (!pattern) {
    return null;
  }

  const grid: Grid = Array.from({ length: size }, () => Array(size).fill(false));

  for (const [row, col] of pattern) {
    if (row + 1 < size && col + 1 < size) {
      grid[row + 1][col + 1] = true;
    }
  }

  return grid;
}

export function patternNames(): string[] {
  return ["glider", "blinker", "block", "beacon"];
}
