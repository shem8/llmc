import { type Task } from "../models/task";

export function toggleTask(task: Task, now: string): Task {
  if (task.status === "pending") {
    return {
      ...task,
      status: "completed",
      completedAt: now,
    };
  } else {
    return {
      ...task,
      status: "pending",
      completedAt: null,
    };
  }
}
