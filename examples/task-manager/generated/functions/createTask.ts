import { type Task, type TaskStatus } from "../models/task";

export function createTask(
  id: string,
  title: string,
  description: string,
  createdAt: string,
): Task {
  return {
    id,
    title: title.trim(),
    description: description.trim(),
    status: "pending" as TaskStatus,
    createdAt,
    completedAt: null,
  };
}
