import type * as React from "react";
import { createContext, useContext, useEffect, useState } from "react";
import { createTask } from "../functions/createTask";
import { toggleTask as toggleTaskStatus } from "../functions/toggleTask";
import { type Task } from "../models/task";

export interface TaskStore {
  tasks: Task[];
  addTask(title: string, description: string): void;
  toggleTask(id: string): void;
  deleteTask(id: string): void;
}

const TaskContext = createContext<TaskStore | null>(null);

export function TaskProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactNode {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const stored = localStorage.getItem("llmc.tasks.v1");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.every(isTask)) {
          return parsed;
        }
      } catch {
        // Silently handle invalid JSON
      }
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem("llmc.tasks.v1", JSON.stringify(tasks));
  }, [tasks]);

  const addTask = (title: string, description: string): void => {
    const newTask = createTask(
      crypto.randomUUID(),
      title,
      description,
      new Date().toISOString(),
    );
    setTasks((prevTasks) => [...prevTasks, newTask]);
  };

  const toggleTask = (id: string): void => {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === id ? toggleTaskStatus(task, new Date().toISOString()) : task,
      ),
    );
  };

  const deleteTask = (id: string): void => {
    setTasks((prevTasks) => prevTasks.filter((task) => task.id !== id));
  };

  const value: TaskStore = {
    tasks,
    addTask,
    toggleTask,
    deleteTask,
  };

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks(): TaskStore {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error("useTasks must be used within a TaskProvider");
  }
  return context;
}

function isTask(obj: unknown): obj is Task {
  return (
    (typeof obj === "object" &&
      obj !== null &&
      typeof (obj as Task).id === "string" &&
      typeof (obj as Task).title === "string" &&
      typeof (obj as Task).description === "string" &&
      typeof (obj as Task).status === "string" &&
      (obj as Task).status === "pending") ||
    ((obj as Task).status === "completed" &&
      typeof (obj as Task).createdAt === "string" &&
      (typeof (obj as Task).completedAt === "string" ||
        (obj as Task).completedAt === null))
  );
}
