import { drawGrid } from "./functions/drawGrid";
import { nextGeneration } from "./functions/nextGeneration";
import { patternNames, placePattern } from "./functions/patterns";

export function main(args: string[]): string {
  const patternName = args[0];
  const patternNamesList = patternNames();

  if (!patternName) {
    return `Usage: life PATTERN [--steps N] [--size N]

Patterns: ${patternNamesList.join(", ")}`;
  }

  if (!patternNamesList.includes(patternName)) {
    return `Unknown pattern: ${patternName}

Patterns: ${patternNamesList.join(", ")}`;
  }

  const steps = args.includes("--steps")
    ? parseInt(args[args.indexOf("--steps") + 1], 10)
    : 4;
  const size = args.includes("--size")
    ? parseInt(args[args.indexOf("--size") + 1], 10)
    : 8;

  if (isNaN(steps) || steps < 0 || steps > 20) {
    return `Invalid steps: ${steps}

Steps must be between 0 and 20.`;
  }

  if (isNaN(size) || size < 5 || size > 30) {
    return `Invalid size: ${size}

Size must be between 5 and 30.`;
  }

  const initialGrid = placePattern(patternName, size);
  if (!initialGrid) {
    return `Failed to place pattern: ${patternName}`;
  }

  let currentGrid = initialGrid;
  const generations: string[] = [];

  for (let i = 0; i <= steps; i++) {
    const aliveCount = currentGrid.flat().filter((cell) => cell).length;
    generations.push(`Generation ${i}: ${aliveCount} alive`);
    generations.push(drawGrid(currentGrid));
    generations.push("");
    currentGrid = nextGeneration(currentGrid);
  }

  return generations.join("\n").trim();
}
