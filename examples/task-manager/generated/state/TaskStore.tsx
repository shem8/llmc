import { createContext, useContext, useEffect, useState } from "react";
import { createTask } from "../functions/createTask";
import { parseTasks } from "../functions/parseTasks";
import { toggleTask as toggleTaskStatus } from "../functions/toggleTask";
import { type Task } from "../models/task";

export interface TaskStore {
  tasks: Task[];
  addTask: (title: string, description: string) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
}

const TaskContext = createContext<TaskStore | null>(null);

export function TaskProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactNode {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const storedTasks = localStorage.getItem("llmc.tasks.v1");
    return parseTasks(storedTasks);
  });

  useEffect(() => {
    localStorage.setItem("llmc.tasks.v1", JSON.stringify(tasks));
  }, [tasks]);

  const addTask = (title: string, description: string) => {
    const newTask = createTask(
      crypto.randomUUID(),
      title,
      description,
      new Date().toISOString(),
    );
    setTasks((prevTasks) => [...prevTasks, newTask]);
  };

  const toggleTask = (id: string) => {
    setTasks((prevTasks) => {
      return prevTasks.map((task) => {
        if (task.id === id) {
          return toggleTaskStatus(task, new Date().toISOString());
        }
        return task;
      });
    });
  };

  const deleteTask = (id: string) => {
    setTasks((prevTasks) => prevTasks.filter((task) => task.id !== id));
  };

  const taskStore: TaskStore = {
    tasks,
    addTask,
    toggleTask,
    deleteTask,
  };

  return <TaskContext.Provider value={taskStore}>{children}</TaskContext.Provider>;
}

export function useTasks(): TaskStore {
  const taskStore = useContext(TaskContext);
  if (!taskStore) {
    throw new Error("useTasks must be used within a TaskProvider");
  }
  return taskStore;
}
