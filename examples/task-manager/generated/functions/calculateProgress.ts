import { type Task } from "../models/task";

export function calculateProgress(tasks: Task[]): number {
  if (tasks.length === 0) {
    return 0;
  }

  const completedTasks = tasks.filter((task) => task.status === "completed").length;
  const progress = (completedTasks / tasks.length) * 100;

  return Math.round(progress);
}
