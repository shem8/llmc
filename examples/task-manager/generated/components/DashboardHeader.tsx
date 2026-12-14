import { type Statistics } from "../models/statistics";
import styles from "../styles/dashboard.module.css";
import { ProgressBar } from "./ProgressBar";

export function DashboardHeader(props: { statistics: Statistics }): React.ReactNode {
  const { total, completed, completionPercentage } = props.statistics;

  return (
    <>
      <h1>My Tasks</h1>
      <p className={styles.summary}>
        {completed} of {total} tasks completed
      </p>
      <ProgressBar value={completionPercentage} label="Completion" />
    </>
  );
}
