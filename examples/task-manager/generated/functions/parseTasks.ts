import { type Task } from "../models/task";

export function parseTasks(taskText: string | null): Task[] {
  if (taskText === null) {
    return [];
  }

  try {
    const tasks = JSON.parse(taskText);

    if (!Array.isArray(tasks)) {
      return [];
    }

    return tasks.every((task) => {
      return (
        typeof task === "object" &&
        task !== null &&
        typeof task.id === "string" &&
        typeof task.title === "string" &&
        typeof task.description === "string" &&
        typeof task.createdAt === "string" &&
        (task.status === "pending" || task.status === "completed") &&
        (typeof task.completedAt === "string" || task.completedAt === null)
      );
    })
      ? tasks
      : [];
  } catch (e) {
    return [];
  }
}
