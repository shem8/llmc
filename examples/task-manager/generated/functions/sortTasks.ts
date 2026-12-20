import { type Task } from "../models/task";
import { type SortDirection } from "../models/taskView";

export function sortTasks(tasks: Task[], sortDirection: SortDirection): Task[] {
  return tasks.slice().sort((a, b) => {
    if (sortDirection === "newest") {
      return b.createdAt.localeCompare(a.createdAt);
    } else {
      return a.createdAt.localeCompare(b.createdAt);
    }
  });
}
