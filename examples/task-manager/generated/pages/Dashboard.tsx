import { EmptyState } from "../components/EmptyState";
import { FilterBar } from "../components/FilterBar";
import { ProgressBar } from "../components/ProgressBar";
import { TaskForm } from "../components/TaskForm";
import { TaskList } from "../components/TaskList";
import { calculateStatistics } from "../functions/calculateStatistics";
import { filterTasks } from "../functions/filterTasks";
import { searchTasks } from "../functions/searchTasks";
import { sortTasks } from "../functions/sortTasks";
import { type SortDirection, type StatusFilter } from "../models/taskView";
import { useTasks } from "../state/TaskStore";
import styles from "../styles/dashboard.module.css";

import { useState } from "react";

export function Dashboard(): React.ReactNode {
  const { tasks, addTask, toggleTask, deleteTask } = useTasks();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [direction, setDirection] = useState<SortDirection>("newest");

  const filteredTasks = filterTasks(tasks, status);
  const searchedTasks = searchTasks(filteredTasks, search);
  const sortedTasks = sortTasks(searchedTasks, direction);

  const statistics = calculateStatistics(tasks);

  const hasTasks = tasks.length > 0;
  const hasMatchingTasks = sortedTasks.length > 0;

  return (
    <main className={styles.page}>
      <h1>My Tasks</h1>
      <p
        className={styles.summary}
      >{`${statistics.completed} of ${statistics.total} tasks completed`}</p>
      <ProgressBar value={statistics.completionPercentage} label="Completion" />
      <TaskForm onAdd={addTask} />
      <FilterBar
        search={search}
        onSearchChange={setSearch}
        status={status}
        onStatusChange={setStatus}
        direction={direction}
        onDirectionChange={setDirection}
      />
      {hasTasks ? (
        hasMatchingTasks ? (
          <TaskList tasks={sortedTasks} onToggle={toggleTask} onDelete={deleteTask} />
        ) : (
          <EmptyState
            title="No matching tasks"
            message="Try a different search or filter."
          />
        )
      ) : (
        <EmptyState
          title="No tasks yet"
          message="Add your first task to get started."
        />
      )}
    </main>
  );
}
