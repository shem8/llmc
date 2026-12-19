import { type Task } from "../models/task";

export function sortTasks(tasks: Task[], sortDirection: "newest" | "oldest"): Task[] {
  return tasks.slice().sort((a, b) => {
    const order = a.createdAt.localeCompare(b.createdAt);
    return sortDirection === "newest" ? -order : order;
  });
}
