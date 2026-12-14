import { describe, expect, it } from "vitest";
import { retryDelay } from "../functions/retryDelay";

describe("retryDelay", () => {
  it("should return 1000 ms for the first retry", () => {
    expect(retryDelay(1)).toBe(1000);
  });

  it("should return 4000 ms for the third retry", () => {
    expect(retryDelay(3)).toBe(4000);
  });

  it("should return null for the fourth retry", () => {
    expect(retryDelay(4)).toBeNull();
  });
});
