import { type Task } from "../models/task";
import { type SortDirection } from "../models/taskView";

export function sortTasks(tasks: Task[], direction: SortDirection): Task[] {
  return tasks.slice().sort((a, b) => {
    const order = a.createdAt.localeCompare(b.createdAt);
    return direction === "newest" ? -order : order;
  });
}
