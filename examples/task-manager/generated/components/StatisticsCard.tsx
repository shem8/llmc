import type * as React from "react";
import styles from "../styles/statistics-card.module.css";

export function StatisticsCard(props: {
  label: string;
  value: string;
}): React.ReactNode {
  return (
    <div className={styles.card}>
      <p className={styles.label}>{props.label}</p>
      <p className={styles.value}>{props.value}</p>
    </div>
  );
}
