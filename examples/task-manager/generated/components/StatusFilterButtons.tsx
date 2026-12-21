import { type StatusFilter } from "../models/taskView";
import styles from "../styles/filter-bar.module.css";

export function StatusFilterButtons({
  currentStatus,
  onChange,
}: {
  currentStatus: StatusFilter;
  onChange: (status: StatusFilter) => void;
}): React.ReactNode {
  return (
    <div role="group" aria-label="Filter by status" className={styles.group}>
      <button
        type="button"
        className={`${styles.option} ${currentStatus === "all" ? styles.active : ""}`}
        aria-pressed={currentStatus === "all"}
        onClick={() => onChange("all")}
      >
        All
      </button>
      <button
        type="button"
        className={`${styles.option} ${currentStatus === "pending" ? styles.active : ""}`}
        aria-pressed={currentStatus === "pending"}
        onClick={() => onChange("pending")}
      >
        Pending
      </button>
      <button
        type="button"
        className={`${styles.option} ${currentStatus === "completed" ? styles.active : ""}`}
        aria-pressed={currentStatus === "completed"}
        onClick={() => onChange("completed")}
      >
        Completed
      </button>
    </div>
  );
}
