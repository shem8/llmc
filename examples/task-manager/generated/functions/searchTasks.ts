import { type Task } from "../models/task";

export function searchTasks(tasks: Task[], query: string): Task[] {
  if (query.trim() === "") {
    return [...tasks];
  }

  const lowerCaseQuery = query.trim().toLowerCase();

  return tasks.filter((task) => task.title.toLowerCase().includes(lowerCaseQuery));
}
