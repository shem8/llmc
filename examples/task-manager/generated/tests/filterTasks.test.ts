import { describe, expect, it } from "vitest";
import { filterTasks } from "../functions/filterTasks";
import { type Task } from "../models/task";

const pendingTask: Task = {
  id: "1",
  title: "Pending Task",
  description: "This task is pending.",
  status: "pending",
  createdAt: new Date().toISOString(),
  completedAt: null,
};

const completedTask: Task = {
  id: "2",
  title: "Completed Task",
  description: "This task is completed.",
  status: "completed",
  createdAt: new Date().toISOString(),
  completedAt: new Date().toISOString(),
};

const tasks: Task[] = [pendingTask, completedTask];

describe("filterTasks", () => {
  it("should return all tasks when filter is 'all'", () => {
    const result = filterTasks(tasks, "all");
    expect(result).toEqual(tasks);
    expect(result).not.toBe(tasks);
  });

  it("should return only pending tasks when filter is 'pending'", () => {
    const result = filterTasks(tasks, "pending");
    expect(result).toEqual([pendingTask]);
    expect(result).not.toBe(tasks);
  });

  it("should return only completed tasks when filter is 'completed'", () => {
    const result = filterTasks(tasks, "completed");
    expect(result).toEqual([completedTask]);
    expect(result).not.toBe(tasks);
  });
});
