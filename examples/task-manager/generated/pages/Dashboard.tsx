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
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [direction, setDirection] = useState<SortDirection>("newest");

  const filteredTasks = filterTasks(tasks, status);
  const searchedTasks = searchTasks(filteredTasks, search);
  const sortedTasks = sortTasks(searchedTasks, direction);

  const statistics = calculateStatistics(tasks);

  return (
    <main className={styles.page}>
      <DashboardHeader statistics={statistics} />
      <TaskForm onAdd={addTask} />
      <FilterBar
        search={search}
        onSearchChange={setSearch}
        status={status}
        onStatusChange={setStatus}
        direction={direction}
        onDirectionChange={setDirection}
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
