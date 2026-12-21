import React from "react";
import { Link, useLocation } from "react-router-dom";
import styles from "../styles/navbar.module.css";

export function Navbar(): React.ReactNode {
  const location = useLocation();

  return (
    <header className={styles.navbar}>
      <span className={styles.brand}>Task Manager</span>
      <nav aria-label="Main" className={styles.links}>
        <Link
          to="/"
          className={`${styles.link} ${location.pathname === "/" ? styles.active : ""}`}
          aria-current={location.pathname === "/" ? "page" : undefined}
        >
          Dashboard
        </Link>
        <Link
          to="/statistics"
          className={`${styles.link} ${location.pathname === "/statistics" ? styles.active : ""}`}
          aria-current={location.pathname === "/statistics" ? "page" : undefined}
        >
          Statistics
        </Link>
      </nav>
    </header>
  );
}
