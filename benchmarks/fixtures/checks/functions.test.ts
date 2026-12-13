// Independently authored behavioral checks for the fixture modules.
import { describe, expect, it } from "vitest";
import { averageRating } from "@generated/functions/averageRating";
import { groupByShelf } from "@generated/functions/groupByShelf";
import { parsePages } from "@generated/functions/parsePages";
import { summarize } from "@generated/functions/summarize";
import { totalPages } from "@generated/functions/totalPages";

const book = (over = {}) => ({ id: "1", title: "T", author: "A", pages: 100, shelf: "finished" as const, rating: null, ...over });

describe("functions/total-pages", () => {
  it("counts finished books only", () => {
    expect(totalPages([])).toBe(0);
    expect(totalPages([book(), book({ pages: 50 }), book({ shelf: "reading", pages: 999 })])).toBe(150);
  });
});
describe("functions/average-rating", () => {
  it("ignores unrated books and rounds to one decimal", () => {
    expect(averageRating([])).toBe(0);
    expect(averageRating([book()])).toBe(0);
    expect(averageRating([book({ rating: 4 }), book({ rating: 4 }), book({ rating: 5 }), book()])).toBe(4.3);
  });
});
describe("functions/group-by-shelf", () => {
  it("always has every shelf and keeps order", () => {
    expect(groupByShelf([])).toEqual({ wishlist: [], reading: [], finished: [] });
    const input = [book({ id: "a" }), book({ id: "b", shelf: "reading" }), book({ id: "c" })];
    const copy = structuredClone(input);
    expect(groupByShelf(input).finished.map((b) => b.id)).toEqual(["a", "c"]);
    expect(input).toEqual(copy);
  });
});
describe("functions/parse-pages", () => {
  it("distinguishes malformed from out of range", () => {
    expect(parsePages(" 304 ")).toEqual({ ok: true, value: 304 });
    expect(parsePages("10000")).toEqual({ ok: true, value: 10000 });
    for (const t of ["0", "10001"]) expect(parsePages(t)).toEqual({ ok: false, message: "Pages must be between 1 and 10000" });
    for (const t of ["", " ", "12a", "-5", "1.5", "1e3"]) expect(parsePages(t)).toEqual({ ok: false, message: "Pages must be a whole number" });
  });
});
describe("functions/summarize", () => {
  it("combines its dependencies", () => {
    expect(summarize([book({ rating: 3 }), book({ shelf: "wishlist" })])).toEqual({ books: 2, pages: 100, averageRating: 3 });
  });
});
