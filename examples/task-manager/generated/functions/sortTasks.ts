import { type Task } from "../models/task";

export function sortTasks(tasks: Task[], sortDirection: "newest" | "oldest"): Task[] {
  return tasks.slice().sort((a, b) => {
    if (sortDirection === "newest") {
      return b.createdAt.localeCompare(a.createdAt);
    } else {
      return a.createdAt.localeCompare(b.createdAt);
    }
  });
}
