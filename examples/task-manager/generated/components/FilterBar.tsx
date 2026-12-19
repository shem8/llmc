import type * as React from "react";
import { type SortDirection, type StatusFilter } from "../models/taskView";
import styles from "../styles/filter-bar.module.css";
import { Input } from "./Input";
import { StatusFilterButtons } from "./StatusFilterButtons";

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

  const toggleSortDirection = () => {
    onDirectionChange(direction === "newest" ? "oldest" : "newest");
  };

  return (
    <div role="search" className={styles.bar}>
      <Input
        id="task-search"
        label="Search tasks"
        value={search}
        onChange={onSearchChange}
        type="search"
        error={null}
      />
      <StatusFilterButtons status={status} onStatusChange={onStatusChange} />
      <button type="button" className={styles.sort} onClick={toggleSortDirection}>
        {direction === "newest" ? "Newest first" : "Oldest first"}
      </button>
    </div>
  );
}
