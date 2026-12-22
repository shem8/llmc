import type * as React from "react";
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
        aria-pressed={currentStatus === "all"}
        onClick={() => onChange("all")}
        className={
          currentStatus === "all" ? `${styles.option} ${styles.active}` : styles.option
        }
      >
        All
      </button>
      <button
        type="button"
        aria-pressed={currentStatus === "pending"}
        onClick={() => onChange("pending")}
        className={
          currentStatus === "pending"
            ? `${styles.option} ${styles.active}`
            : styles.option
        }
      >
        Pending
      </button>
      <button
        type="button"
        aria-pressed={currentStatus === "completed"}
        onClick={() => onChange("completed")}
        className={
          currentStatus === "completed"
            ? `${styles.option} ${styles.active}`
            : styles.option
        }
      >
        Completed
      </button>
    </div>
  );
}
