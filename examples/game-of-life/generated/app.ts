import { drawGrid } from "./functions/drawGrid";
import { nextGeneration } from "./functions/nextGeneration";
import { patternNames, placePattern } from "./functions/patterns";

export function main(args: string[]): string {
  if (args.length === 0) {
    return `Usage: life PATTERN [--steps N] [--size N]

Patterns: ${patternNames.join(", ")}`;
  }

  const patternName = args[0];
  let steps = 4;
  let size = 8;

  for (let i = 1; i < args.length; i += 2) {
    if (args[i] === "--steps") {
      if (i + 1 < args.length && !isNaN(Number(args[i + 1]))) {
        const stepsValue = Number(args[i + 1]);
        if (stepsValue >= 0 && stepsValue <= 20) {
          steps = stepsValue;
        } else {
          return "--steps must be between 0 and 20.";
        }
      } else {
        return "--steps requires a number value.";
      }
    } else if (args[i] === "--size") {
      if (i + 1 < args.length && !isNaN(Number(args[i + 1]))) {
        const sizeValue = Number(args[i + 1]);
        if (sizeValue >= 5 && sizeValue <= 30) {
          size = sizeValue;
        } else {
          return "--size must be between 5 and 30.";
        }
      } else {
        return "--size requires a number value.";
      }
    } else {
      return `Unknown option: ${args[i]}. Use --steps or --size.`;
    }
  }

  if (!patternNames.includes(patternName)) {
    return `Unknown pattern: ${patternName}. Use one of: ${patternNames.join(", ")}`;
  }

  const initialGrid = placePattern(patternName, size);
  if (!initialGrid) {
    return `Failed to place pattern: ${patternName}.`;
  }

  const generations: string[] = [];
  let currentGrid = initialGrid;

  for (let i = 0; i <= steps; i++) {
    const aliveCount = currentGrid.flat().filter((cell) => cell).length;
    generations.push(`Generation ${i}: ${aliveCount} alive`);
    generations.push(drawGrid(currentGrid));
    generations.push("");
    currentGrid = nextGeneration(currentGrid);
  }

  return generations.join("\n").trim();
}
