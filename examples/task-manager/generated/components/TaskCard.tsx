import type * as React from "react";
import { type Task } from "../models/task";
import styles from "../styles/task-card.module.css";

export function TaskCard(props: {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}): React.ReactNode {
  const { task, onToggle, onDelete } = props;

  return (
    <article className={styles.card}>
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={task.status === "completed"}
        onChange={() => onToggle(task.id)}
        aria-label={`Mark ${task.title} as completed`}
      />
      <div className={styles.content}>
        <h3
          className={
            styles.title + (task.status === "completed" ? ` ${styles.completed}` : "")
          }
        >
          {task.title}
        </h3>
        {task.description && <p className={styles.description}>{task.description}</p>}
      </div>
      <button
        type="button"
        className={styles.deleteButton}
        onClick={() => onDelete(task.id)}
        aria-label={`Delete ${task.title}`}
      >
        Delete
      </button>
    </article>
  );
}
