import type * as React from "react";
import { type SortDirection, type StatusFilter } from "../models/taskView";
import styles from "../styles/filter-bar.module.css";
import { Input } from "./Input";
import { StatusFilterButtons } from "./StatusFilterButtons";

export function FilterBar({
  searchValue,
  onSearchChange,
  currentStatus,
  onStatusChange,
  sortDirection,
  onDirectionChange,
}: {
  searchValue: string;
  onSearchChange: (value: string) => void;
  currentStatus: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
  sortDirection: SortDirection;
  onDirectionChange: (direction: SortDirection) => void;
}): React.ReactNode {
  const handleSortClick = () => {
    onDirectionChange(sortDirection === "newest" ? "oldest" : "newest");
  };

  return (
    <div role="search" className={styles.bar}>
      <Input
        id="task-search"
        label="Search tasks"
        value={searchValue}
        onChange={onSearchChange}
        type="search"
        error={null}
      />
      <StatusFilterButtons
        currentStatus={currentStatus}
        onStatusChange={onStatusChange}
      />
      <button type="button" className={styles.sort} onClick={handleSortClick}>
        {sortDirection === "newest" ? "Newest first" : "Oldest first"}
      </button>
    </div>
  );
}
