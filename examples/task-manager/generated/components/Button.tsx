import type * as React from "react";
import styles from "../styles/button.module.css";

export function Button({
  variant,
  type,
  onClick,
  children,
}: {
  variant: "primary" | "secondary" | "danger";
  type: "button" | "submit";
  onClick?: () => void;
  children: React.ReactNode;
}): React.ReactNode {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`${styles.button} ${styles[variant]}`}
    >
      {children}
    </button>
  );
}
