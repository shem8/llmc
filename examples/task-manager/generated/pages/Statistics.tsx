import type * as React from "react";
import { ProgressBar } from "../components/ProgressBar";
import { StatisticsCard } from "../components/StatisticsCard";
import { calculateStatistics } from "../functions/calculateStatistics";
import { useTasks } from "../state/TaskStore";
import styles from "../styles/statistics.module.css";

export function Statistics(): React.ReactNode {
  const { tasks } = useTasks();
  const statistics = calculateStatistics(tasks);

  return (
    <main className={styles.page}>
      <h1>Statistics</h1>
      <div className={styles.grid}>
        <StatisticsCard label="Total tasks" value={statistics.total.toString()} />
        <StatisticsCard
          label="Completed tasks"
          value={statistics.completed.toString()}
        />
        <StatisticsCard label="Pending tasks" value={statistics.pending.toString()} />
        <StatisticsCard
          label="Completion rate"
          value={`${statistics.completionPercentage}%`}
        />
      </div>
      <ProgressBar value={statistics.completionPercentage} label="Overall progress" />
    </main>
  );
}
