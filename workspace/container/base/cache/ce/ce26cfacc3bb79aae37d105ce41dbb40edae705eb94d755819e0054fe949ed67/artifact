import { type Statistics } from "../models/statistics";
import { type Task } from "../models/task";
import { calculateProgress } from "./calculateProgress";

export function calculateStatistics(tasks: Task[]): Statistics {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.status === "completed").length;
  const pending = tasks.filter((task) => task.status === "pending").length;
  const completionPercentage = calculateProgress(tasks);

  return {
    total,
    completed,
    pending,
    completionPercentage,
  };
}
