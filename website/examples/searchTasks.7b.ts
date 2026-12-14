import { type Task } from "../models/task";

export function searchTasks(tasks: Task[], query: string): Task[] {
  if (query.trim() === "") {
    return [...tasks];
  }

  const normalizedQuery = query.toLowerCase().trim();

  return tasks.filter((task) => {
    const normalizedTitle = task.title.toLowerCase().trim();
    return normalizedTitle.includes(normalizedQuery);
  });
}
