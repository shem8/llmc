import { type Grid } from "../models/grid";

export function nextGeneration(grid: Grid): Grid {
  const rows = grid.length;
  const cols = grid[0].length;
  const newGrid: Grid = Array.from({ length: rows }, () => Array(cols).fill(false));

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const liveNeighbors = countLiveNeighbors(grid, i, j);

      if (grid[i][j]) {
        if (liveNeighbors === 2 || liveNeighbors === 3) {
          newGrid[i][j] = true;
        }
      } else {
        if (liveNeighbors === 3) {
          newGrid[i][j] = true;
        }
      }
    }
  }

  return newGrid;
}

function countLiveNeighbors(grid: Grid, row: number, col: number): number {
  let count = 0;
  const rows = grid.length;
  const cols = grid[0].length;

  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      if (i === 0 && j === 0) continue;

      const newRow = row + i;
      const newCol = col + j;

      if (newRow >= 0 && newRow < rows && newCol >= 0 && newCol < cols) {
        if (grid[newRow][newCol]) {
          count++;
        }
      }
    }
  }

  return count;
}
