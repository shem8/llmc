import type * as React from "react";
import styles from "../styles/empty-state.module.css";

export function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}): React.ReactNode {
  return (
    <div role="status" className={styles.empty}>
      <p className={styles.heading}>{title}</p>
      <p className={styles.message}>{message}</p>
    </div>
  );
}
