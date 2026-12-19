import React from "react";
import { NavLink } from "react-router-dom";
import styles from "../styles/navbar.module.css";

export function Navbar(): React.ReactNode {
  return (
    <header className={styles.navbar}>
      <span className={styles.brand}>Task Manager</span>
      <nav aria-label="Main" className={styles.links}>
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            isActive ? `${styles.link} ${styles.active}` : styles.link
          }
        >
          Dashboard
        </NavLink>
        <NavLink
          to="/statistics"
          className={({ isActive }) =>
            isActive ? `${styles.link} ${styles.active}` : styles.link
          }
        >
          Statistics
        </NavLink>
      </nav>
    </header>
  );
}
