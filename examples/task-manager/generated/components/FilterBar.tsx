import { useState } from "react";
import { type StatusFilter } from "../models/taskView";
import styles from "../styles/filter-bar.module.css";
import { Input } from "./Input";
import { StatusFilterButtons } from "./StatusFilterButtons";

export function FilterBar({
  initialSearchText,
  initialStatus,
  initialSortDirection,
  onSearchChange,
  onStatusChange,
  onSortChange,
}: {
  initialSearchText: string;
  initialStatus: StatusFilter;
  initialSortDirection: "newest" | "oldest";
  onSearchChange: (searchText: string) => void;
  onStatusChange: (status: StatusFilter) => void;
  onSortChange: (direction: "newest" | "oldest") => void;
}): React.ReactNode {
  const [searchText, setSearchText] = useState(initialSearchText);
  const [status, setStatus] = useState(initialStatus);
  const [sortDirection, setSortDirection] = useState(initialSortDirection);

  const handleSearchChange = (newValue: string) => {
    setSearchText(newValue);
    onSearchChange(newValue);
  };

  const handleStatusChange = (newStatus: StatusFilter) => {
    setStatus(newStatus);
    onStatusChange(newStatus);
  };

  const handleSortChange = () => {
    const newDirection = sortDirection === "newest" ? "oldest" : "newest";
    setSortDirection(newDirection);
    onSortChange(newDirection);
  };

  return (
    <div role="search" className={styles.bar}>
      <Input
        id="task-search"
        label="Search tasks"
        value={searchText}
        type="search"
        error={null}
        onChange={handleSearchChange}
      />
      <StatusFilterButtons currentStatus={status} onChange={handleStatusChange} />
      <button type="button" className={styles.sort} onClick={handleSortChange}>
        {sortDirection === "newest" ? "Newest first" : "Oldest first"}
      </button>
    </div>
  );
}
