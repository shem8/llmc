import { describe, expect, it } from "vitest";
import { main } from "../app";

describe("Life Tests", () => {
  it("glider, --steps, 1, --size, 5", () => {
    const args = ["glider", "--steps", "1", "--size", "5"];
    const result = main(args);
    const expected = [
      "Generation 0: 5 alive",
      "·····",
      "··█··",
      "···█·",
      "·███·",
      "·····",
      "",
      "Generation 1: 5 alive",
      "·····",
      "·····",
      "·█·█·",
      "··██·",
      "··█··",
    ].join("\n");
    expect(result).toBe(expected);
  });

  it("block, --steps, 0, --size, 5", () => {
    const args = ["block", "--steps", "0", "--size", "5"];
    const result = main(args);
    expect(result).toContain("Generation 0: 4 alive");
    expect(result).not.toContain("Generation 1");
  });

  it("No arguments", () => {
    const args: string[] = [];
    const result = main(args);
    expect(result).toContain("glider");
    expect(result).toContain("--steps");
  });

  it("spaceship", () => {
    const args = ["spaceship"];
    const result = main(args);
    expect(result).toContain("glider");
  });

  it("glider, --steps, 99", () => {
    const args = ["glider", "--steps", "99"];
    const result = main(args);
    expect(result).toContain("20");
    expect(result).not.toContain("Generation");
  });
});
