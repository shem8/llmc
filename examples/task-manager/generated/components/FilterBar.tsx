import type * as React from "react";
import { type SortDirection, type StatusFilter } from "../models/taskView";
import styles from "../styles/filter-bar.module.css";
import { Input } from "./Input";
import { StatusFilterButtons } from "./StatusFilterButtons";

export function FilterBar({
  searchText,
  statusFilter,
  sortDirection,
  onSearchChange,
  onStatusChange,
  onDirectionChange,
}: {
  searchText: string;
  statusFilter: StatusFilter;
  sortDirection: SortDirection;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: StatusFilter) => void;
  onDirectionChange: (direction: SortDirection) => void;
}): React.ReactNode {
  return (
    <div role="search" className={styles.bar}>
      <Input
        id="task-search"
        label="Search tasks"
        value={searchText}
        onChange={onSearchChange}
        type="search"
        error={null}
      />
      <StatusFilterButtons
        currentStatus={statusFilter}
        onStatusChange={onStatusChange}
      />
      <button
        type="button"
        className={styles.sort}
        onClick={() =>
          onDirectionChange(sortDirection === "newest" ? "oldest" : "newest")
        }
      >
        {sortDirection === "newest" ? "Newest first" : "Oldest first"}
      </button>
    </div>
  );
}
