import styles from "../styles/empty-state.module.css";

export function EmptyState(props: { title: string; message: string }): React.ReactNode {
  return (
    <div role="status" className={styles.empty}>
      <p className={styles.heading}>{props.title}</p>
      <p className={styles.message}>{props.message}</p>
    </div>
  );
}
