import type * as React from "react";
import { type Task } from "../models/task";
import styles from "../styles/task-list.module.css";
import { TaskCard } from "./TaskCard";

export function TaskList({
  tasks,
  onToggle,
  onDelete,
}: {
  tasks: Task[];
  onToggle: (taskId: string) => void;
  onDelete: (taskId: string) => void;
}): React.ReactNode {
  return (
    <ul aria-label="Tasks" className={styles.list}>
      {tasks.map((task) => (
        <li key={task.id}>
          <TaskCard task={task} onToggle={onToggle} onDelete={onDelete} />
        </li>
      ))}
    </ul>
  );
}
