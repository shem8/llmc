import { type Task } from "../models/task";

export function toggleTask(task: Task, currentTime: string): Task {
  if (task.status === "pending") {
    return {
      ...task,
      status: "completed",
      completedAt: currentTime,
    };
  } else {
    return {
      ...task,
      status: "pending",
      completedAt: null,
    };
  }
}
