import styles from "../styles/progress-bar.module.css";

export function ProgressBar(props: { value: number; label: string }): React.ReactNode {
  const { value, label } = props;

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <span>{label}</span>
        <span>{value}%</span>
      </header>
      <progress className={styles.bar} value={value} max={100} aria-label={label} />
    </div>
  );
}
