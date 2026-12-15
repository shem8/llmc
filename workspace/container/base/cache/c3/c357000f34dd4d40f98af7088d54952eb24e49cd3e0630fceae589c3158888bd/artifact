import { type Task } from "../models/task";
import styles from "../styles/task-list.module.css";
import { TaskCard } from "./TaskCard";

export function TaskList(props: {
  tasks: Task[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}): React.ReactNode {
  return (
    <ul className={styles.list} aria-label="Tasks">
      {props.tasks.map((task) => (
        <li key={task.id}>
          <TaskCard task={task} onToggle={props.onToggle} onDelete={props.onDelete} />
        </li>
      ))}
    </ul>
  );
}
