import { describe, expect, it } from "vitest";
import { filterTasks } from "../functions/filterTasks";
import { type Task } from "../models/task";

describe("filterTasks", () => {
  const tasks: Task[] = [
    {
      id: "1",
      title: "Task 1",
      description: "Pending task",
      status: "pending",
      createdAt: "2023-10-01T12:00:00Z",
      completedAt: null,
    },
    {
      id: "2",
      title: "Task 2",
      description: "Completed task",
      status: "completed",
      createdAt: "2023-10-02T12:00:00Z",
      completedAt: "2023-10-03T12:00:00Z",
    },
  ];

  it("returns all tasks when filter is 'all'", () => {
    const result = filterTasks(tasks, "all");
    expect(result).toEqual(tasks);
    expect(result).not.toBe(tasks);
  });

  it("returns only pending tasks when filter is 'pending'", () => {
    const result = filterTasks(tasks, "pending");
    expect(result).toEqual([tasks[0]]);
    expect(result).not.toBe(tasks);
  });

  it("returns only completed tasks when filter is 'completed'", () => {
    const result = filterTasks(tasks, "completed");
    expect(result).toEqual([tasks[1]]);
    expect(result).not.toBe(tasks);
  });
});
