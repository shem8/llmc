import { type StatusFilter } from "../models/taskView";
import styles from "../styles/filter-bar.module.css";

export function StatusFilterButtons({
  currentStatus,
  onStatusChange,
}: {
  currentStatus: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
}): React.ReactNode {
  return (
    <div role="group" aria-label="Filter by status" className={styles.group}>
      <button
        type="button"
        className={`${styles.option} ${currentStatus === "all" ? styles.active : ""}`}
        aria-pressed={currentStatus === "all"}
        onClick={() => onStatusChange("all")}
      >
        All
      </button>
      <button
        type="button"
        className={`${styles.option} ${currentStatus === "pending" ? styles.active : ""}`}
        aria-pressed={currentStatus === "pending"}
        onClick={() => onStatusChange("pending")}
      >
        Pending
      </button>
      <button
        type="button"
        className={`${styles.option} ${currentStatus === "completed" ? styles.active : ""}`}
        aria-pressed={currentStatus === "completed"}
        onClick={() => onStatusChange("completed")}
      >
        Completed
      </button>
    </div>
  );
}
