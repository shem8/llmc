import { useState } from "react";
import { DashboardHeader } from "../components/DashboardHeader";
import { FilterBar } from "../components/FilterBar";
import { TaskForm } from "../components/TaskForm";
import { TaskResults } from "../components/TaskResults";
import { calculateStatistics } from "../functions/calculateStatistics";
import { filterTasks } from "../functions/filterTasks";
import { searchTasks } from "../functions/searchTasks";
import { sortTasks } from "../functions/sortTasks";
import { type SortDirection, type StatusFilter } from "../models/taskView";
import { useTasks } from "../state/TaskStore";
import styles from "../styles/dashboard.module.css";

export function Dashboard(): React.ReactNode {
  const { tasks, addTask, toggleTask, deleteTask } = useTasks();
  const [searchValue, setSearchValue] = useState("");
  const [currentStatus, setCurrentStatus] = useState<StatusFilter>("all");
  const [sortDirection, setSortDirection] = useState<SortDirection>("newest");

  const filteredTasks = filterTasks(tasks, currentStatus);
  const searchedTasks = searchTasks(filteredTasks, searchValue);
  const sortedTasks = sortTasks(searchedTasks, sortDirection);

  const statistics = calculateStatistics(tasks);

  return (
    <main className={styles.page}>
      <DashboardHeader statistics={statistics} />
      <TaskForm onAdd={addTask} />
      <FilterBar
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        currentStatus={currentStatus}
        onStatusChange={setCurrentStatus}
        sortDirection={sortDirection}
        onDirectionChange={setSortDirection}
      />
      <TaskResults
        tasks={sortedTasks}
        total={tasks.length}
        onToggle={toggleTask}
        onDelete={deleteTask}
      />
    </main>
  );
}
