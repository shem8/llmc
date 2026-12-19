import type * as React from "react";
import styles from "../styles/input.module.css";

export function Input(props: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type: "text" | "search";
  error: string | null;
}): React.ReactNode {
  const { id, label, value, onChange, type, error } = props;

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={styles.input}
        aria-invalid={error !== null}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
