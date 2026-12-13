import type * as React from "react";
import styles from "../styles/button.module.css";

export function Button(props: {
  children: React.ReactNode;
  variant: "primary" | "secondary" | "danger";
  type: "button" | "submit";
  onClick?: () => void;
}): React.ReactNode {
  const { children, variant, type, onClick } = props;

  return (
    <button
      type={type}
      className={`${styles.button} ${styles[variant]}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
