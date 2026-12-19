import { type StatusFilter } from "../models/taskView";
import styles from "../styles/filter-bar.module.css";

export function StatusFilterButtons(props: {
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
}): React.ReactNode {
  const { status, onStatusChange } = props;

  return (
    <div role="group" aria-label="Filter by status" className={styles.group}>
      <button
        type="button"
        className={`${styles.option} ${status === "all" ? styles.active : ""}`}
        aria-pressed={status === "all"}
        onClick={() => onStatusChange("all")}
      >
        All
      </button>
      <button
        type="button"
        className={`${styles.option} ${status === "pending" ? styles.active : ""}`}
        aria-pressed={status === "pending"}
        onClick={() => onStatusChange("pending")}
      >
        Pending
      </button>
      <button
        type="button"
        className={`${styles.option} ${status === "completed" ? styles.active : ""}`}
        aria-pressed={status === "completed"}
        onClick={() => onStatusChange("completed")}
      >
        Completed
      </button>
    </div>
  );
}
