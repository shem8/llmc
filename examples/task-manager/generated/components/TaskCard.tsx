import React from "react";
import { type Task } from "../models/task";
import styles from "../styles/task-card.module.css";

export function TaskCard({
  task,
  onToggle,
  onDelete,
}: {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}): React.ReactNode {
  const handleToggle = () => {
    onToggle(task.id);
  };

  const handleDelete = () => {
    onDelete(task.id);
  };

  return (
    <article className={styles.card}>
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={task.status === "completed"}
        onChange={handleToggle}
        aria-label={`Mark ${task.title} as completed`}
      />
      <div className={styles.content}>
        <h3
          className={`${styles.title} ${task.status === "completed" ? styles.completed : ""}`}
        >
          {task.title}
        </h3>
        {task.description && <p className={styles.description}>{task.description}</p>}
      </div>
      <button
        type="button"
        className={styles.deleteButton}
        onClick={handleDelete}
        aria-label={`Delete ${task.title}`}
      >
        Delete
      </button>
    </article>
  );
}
