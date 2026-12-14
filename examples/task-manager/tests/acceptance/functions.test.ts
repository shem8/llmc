// Independent acceptance tests for business logic. Written from the
// specifications, without reference to the generated implementation.
import { describe, expect, it } from "vitest";
import { calculateProgress } from "@generated/functions/calculateProgress";
import { calculateStatistics } from "@generated/functions/calculateStatistics";
import { createTask } from "@generated/functions/createTask";
import { filterTasks } from "@generated/functions/filterTasks";
import { parseTasks } from "@generated/functions/parseTasks";
import { searchTasks } from "@generated/functions/searchTasks";
import { sortTasks } from "@generated/functions/sortTasks";
import { toggleTask } from "@generated/functions/toggleTask";
import { validateTask } from "@generated/functions/validateTask";
import type { Task } from "@generated/models/task";

const task = (over: Partial<Task> = {}): Task => ({
  id: "1", title: "Write docs", description: "", status: "pending",
  createdAt: "2026-01-01T00:00:00.000Z", completedAt: null, ...over,
});
const done = (over: Partial<Task> = {}) => task({ status: "completed", completedAt: "2026-01-02T00:00:00.000Z", ...over });
const unchanged = (input: Task[], f: (t: Task[]) => unknown) => {
  const before = structuredClone(input);
  f(input);
  expect(input).toEqual(before);
};

describe("calculateProgress", () => {
  it.each([
    [[], 0], [[task()], 0], [[done()], 100],
    [[done(), task(), task()], 33], [[done(), done(), task()], 67], [[done(), done(), done(), task()], 75],
  ] as [Task[], number][])("case %#", (tasks, expected) => {
    expect(calculateProgress(tasks)).toBe(expected);
    unchanged(tasks, calculateProgress);
  });
});

it("calculateStatistics", () => {
  expect(calculateStatistics([])).toEqual({ total: 0, completed: 0, pending: 0, completionPercentage: 0 });
  expect(calculateStatistics([done(), task(), task()])).toEqual({ total: 3, completed: 1, pending: 2, completionPercentage: 33 });
});

it("createTask", () => {
  expect(createTask("x", "  Title ", " text ", "2026-03-04T05:06:07.000Z")).toEqual({
    id: "x", title: "Title", description: "text", status: "pending", createdAt: "2026-03-04T05:06:07.000Z", completedAt: null,
  });
});

it("validateTask", () => {
  for (const t of ["", "   ", "\t\n"]) expect(validateTask(t)).toBe("Title is required");
  expect(validateTask("a".repeat(100))).toBeNull();
  expect(validateTask(` ${"a".repeat(100)} `)).toBeNull();
  expect(validateTask("a".repeat(101))).toBe("Title must be 100 characters or fewer");
});

it("filterTasks", () => {
  const tasks = [task({ id: "a" }), done({ id: "b" }), task({ id: "c" })];
  const ids = (f: "all" | "pending" | "completed") => filterTasks(tasks, f).map((t) => t.id);
  expect(ids("all")).toEqual(["a", "b", "c"]);
  expect(ids("pending")).toEqual(["a", "c"]);
  expect(ids("completed")).toEqual(["b"]);
  expect(filterTasks(tasks, "all")).not.toBe(tasks);
  unchanged(tasks, (t) => filterTasks(t, "pending"));
});

it("searchTasks", () => {
  const tasks = [task({ id: "a", title: "Buy MILK" }), task({ id: "b", title: "Walk", description: "milk" })];
  expect(searchTasks(tasks, " milk ").map((t) => t.id)).toEqual(["a"]);
  expect(searchTasks(tasks, "  ")).toEqual(tasks);
  expect(searchTasks(tasks, "")).not.toBe(tasks);
  expect(searchTasks(tasks, "(")).toEqual([]);
});

it("sortTasks", () => {
  const tasks = ["2026-01-02", "2026-01-03", "2026-01-01", "2026-01-02"].map((d, i) => task({ id: String(i), createdAt: `${d}T00:00:00.000Z` }));
  expect(sortTasks(tasks, "newest").map((t) => t.id)).toEqual(["1", "0", "3", "2"]);
  expect(sortTasks(tasks, "oldest").map((t) => t.id)).toEqual(["2", "0", "3", "1"]);
  unchanged(tasks, (t) => sortTasks(t, "oldest"));
});

it("toggleTask", () => {
  const now = "2026-05-05T00:00:00.000Z";
  const t = Object.freeze(task());
  expect(toggleTask(t, now)).toEqual({ ...t, status: "completed", completedAt: now });
  expect(toggleTask(done(), now)).toEqual(task());
});

describe("parseTasks", () => {
  it("keeps valid tasks in order", () => {
    const tasks = [task(), done({ id: "2" })];
    expect(parseTasks(JSON.stringify(tasks))).toEqual(tasks);
    expect(parseTasks("[]")).toEqual([]);
  });
  it.each([null, "", "{oops", "null", "1", '{"a":1}', "[null]", "[1]"])("rejects %j", (stored) => {
    expect(parseTasks(stored)).toEqual([]);
  });
  // Every field matters for both statuses: damage one at a time.
  for (const valid of [task(), done()]) {
    for (const key of Object.keys(valid)) {
      it(`rejects a ${valid.status} task with a damaged ${key}`, () => {
        expect(parseTasks(JSON.stringify([task(), { ...valid, [key]: 7 }]))).toEqual([]);
        expect(parseTasks(JSON.stringify([{ ...valid, [key]: undefined }]))).toEqual([]);
      });
    }
  }
});
