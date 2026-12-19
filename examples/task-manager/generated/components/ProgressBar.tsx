import React from "react";
import styles from "../styles/progress-bar.module.css";

export function ProgressBar(props: { value: number; label: string }): React.ReactNode {
  const { value, label } = props;

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <progress className={styles.bar} value={value} max={100} aria-label={label} />
    </div>
  );
}
