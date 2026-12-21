import { describe, expect, it } from "vitest";
import { calculateProgress } from "../functions/calculateProgress";
import { type Task, type TaskStatus } from "../models/task";

const createTask = (status: TaskStatus): Task => ({
  id: "1",
  title: "Test Task",
  description: "A test task",
  status,
  createdAt: new Date().toISOString(),
  completedAt: status === "completed" ? new Date().toISOString() : null,
});

describe("calculateProgress", () => {
  it("returns zero for an empty list", () => {
    const tasks: Task[] = [];
    expect(calculateProgress(tasks)).toBe(0);
    expect(tasks).toEqual([]);
  });

  it("returns 75 for three completed tasks out of four", () => {
    const tasks: Task[] = [
      createTask("completed"),
      createTask("completed"),
      createTask("completed"),
      createTask("pending"),
    ];
    expect(calculateProgress(tasks)).toBe(75);
    expect(tasks.length).toBe(4);
  });

  it("returns 33 for one completed task out of three", () => {
    const tasks: Task[] = [
      createTask("completed"),
      createTask("pending"),
      createTask("pending"),
    ];
    expect(calculateProgress(tasks)).toBe(33);
    expect(tasks.length).toBe(3);
  });

  it("returns 100 for all completed tasks", () => {
    const tasks: Task[] = [
      createTask("completed"),
      createTask("completed"),
      createTask("completed"),
    ];
    expect(calculateProgress(tasks)).toBe(100);
    expect(tasks.length).toBe(3);
  });
});
