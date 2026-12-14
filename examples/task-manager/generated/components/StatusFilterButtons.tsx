import { type StatusFilter } from "../models/taskView";
import styles from "../styles/filter-bar.module.css";

export function StatusFilterButtons(props: {
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
}): React.ReactNode {
  const { status, onStatusChange } = props;

  return (
    <div className={styles.group} role="group" aria-label="Filter by status">
      <button
        className={`${styles.option} ${status === "all" ? styles.active : ""}`}
        type="button"
        onClick={() => onStatusChange("all")}
        aria-pressed={status === "all"}
      >
        All
      </button>
      <button
        className={`${styles.option} ${status === "pending" ? styles.active : ""}`}
        type="button"
        onClick={() => onStatusChange("pending")}
        aria-pressed={status === "pending"}
      >
        Pending
      </button>
      <button
        className={`${styles.option} ${status === "completed" ? styles.active : ""}`}
        type="button"
        onClick={() => onStatusChange("completed")}
        aria-pressed={status === "completed"}
      >
        Completed
      </button>
    </div>
  );
}
