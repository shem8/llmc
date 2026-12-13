import { describe, expect, it } from "vitest";
import { calculateProgress } from "../functions/calculateProgress";
import { type Task } from "../models/task";

describe("calculateProgress", () => {
  it("returns zero for an empty list", () => {
    const tasks: Task[] = [];
    expect(calculateProgress(tasks)).toBe(0);
  });

  it("returns 75 for three completed tasks out of four", () => {
    const tasks: Task[] = [
      {
        id: "1",
        title: "Task 1",
        description: "",
        status: "completed",
        createdAt: "",
        completedAt: "",
      },
      {
        id: "2",
        title: "Task 2",
        description: "",
        status: "completed",
        createdAt: "",
        completedAt: "",
      },
      {
        id: "3",
        title: "Task 3",
        description: "",
        status: "completed",
        createdAt: "",
        completedAt: "",
      },
      {
        id: "4",
        title: "Task 4",
        description: "",
        status: "pending",
        createdAt: "",
        completedAt: null,
      },
    ];
    expect(calculateProgress(tasks)).toBe(75);
  });

  it("returns 33 for one completed task out of three", () => {
    const tasks: Task[] = [
      {
        id: "1",
        title: "Task 1",
        description: "",
        status: "completed",
        createdAt: "",
        completedAt: "",
      },
      {
        id: "2",
        title: "Task 2",
        description: "",
        status: "pending",
        createdAt: "",
        completedAt: null,
      },
      {
        id: "3",
        title: "Task 3",
        description: "",
        status: "pending",
        createdAt: "",
        completedAt: null,
      },
    ];
    expect(calculateProgress(tasks)).toBe(33);
  });

  it("returns 100 for all completed tasks", () => {
    const tasks: Task[] = [
      {
        id: "1",
        title: "Task 1",
        description: "",
        status: "completed",
        createdAt: "",
        completedAt: "",
      },
      {
        id: "2",
        title: "Task 2",
        description: "",
        status: "completed",
        createdAt: "",
        completedAt: "",
      },
      {
        id: "3",
        title: "Task 3",
        description: "",
        status: "completed",
        createdAt: "",
        completedAt: "",
      },
    ];
    expect(calculateProgress(tasks)).toBe(100);
  });

  it("does not modify the input array", () => {
    const tasks: Task[] = [
      {
        id: "1",
        title: "Task 1",
        description: "",
        status: "completed",
        createdAt: "",
        completedAt: "",
      },
      {
        id: "2",
        title: "Task 2",
        description: "",
        status: "pending",
        createdAt: "",
        completedAt: null,
      },
    ];
    const originalTasks = [...tasks];
    calculateProgress(tasks);
    expect(tasks).toEqual(originalTasks);
  });
});
