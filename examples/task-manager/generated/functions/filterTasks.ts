import { type Task } from "../models/task";
import { type StatusFilter } from "../models/taskView";

export function filterTasks(tasks: Task[], filter: StatusFilter): Task[] {
  if (filter === "all") {
    return [...tasks];
  }

  return tasks.filter((task) => task.status === filter);
}
