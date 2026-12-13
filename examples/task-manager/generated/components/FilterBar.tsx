import { type SortDirection, type StatusFilter } from "../models/taskView";
import styles from "../styles/filter-bar.module.css";
import { Input } from "./Input";

export function FilterBar(props: {
  search: string;
  onSearchChange: (search: string) => void;
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
  direction: SortDirection;
  onDirectionChange: (direction: SortDirection) => void;
}): React.ReactNode {
  const {
    search,
    onSearchChange,
    status,
    onStatusChange,
    direction,
    onDirectionChange,
  } = props;

  const handleStatusClick = (newStatus: StatusFilter) => {
    if (newStatus !== status) {
      onStatusChange(newStatus);
    }
  };

  const handleSortClick = () => {
    onDirectionChange(direction === "newest" ? "oldest" : "newest");
  };

  return (
    <div className={styles.bar} role="search">
      <Input
        id="task-search"
        label="Search tasks"
        value={search}
        onChange={onSearchChange}
        type="search"
        error={null}
      />
      <div className={styles.group} role="group" aria-label="Filter by status">
        <button
          className={`${styles.option} ${status === "all" ? styles.active : ""}`}
          onClick={() => handleStatusClick("all")}
          aria-pressed={status === "all"}
          type="button"
        >
          All
        </button>
        <button
          className={`${styles.option} ${status === "pending" ? styles.active : ""}`}
          onClick={() => handleStatusClick("pending")}
          aria-pressed={status === "pending"}
          type="button"
        >
          Pending
        </button>
        <button
          className={`${styles.option} ${status === "completed" ? styles.active : ""}`}
          onClick={() => handleStatusClick("completed")}
          aria-pressed={status === "completed"}
          type="button"
        >
          Completed
        </button>
      </div>
      <button className={styles.sort} onClick={handleSortClick} type="button">
        {direction === "newest" ? "Newest first" : "Oldest first"}
      </button>
    </div>
  );
}
