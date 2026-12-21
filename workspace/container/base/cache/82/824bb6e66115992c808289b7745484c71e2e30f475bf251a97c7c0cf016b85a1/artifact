import type * as React from "react";
import { type Statistics } from "../models/statistics";
import styles from "../styles/dashboard.module.css";
import { ProgressBar } from "./ProgressBar";

export function DashboardHeader({
  statistics,
}: {
  statistics: Statistics;
}): React.ReactNode {
  return (
    <>
      <h1>My Tasks</h1>
      <p className={styles.summary}>
        {statistics.completed} of {statistics.total} tasks completed
      </p>
      <ProgressBar value={statistics.completionPercentage} label="Completion" />
    </>
  );
}
