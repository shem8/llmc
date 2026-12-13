import { NavLink } from "react-router-dom";
import styles from "../styles/navbar.module.css";

export function Navbar(): React.ReactNode {
  return (
    <header className={styles.navbar}>
      <span className={styles.brand}>Task Manager</span>
      <nav className={styles.links} aria-label="Main">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `${styles.link} ${isActive ? styles.active : ""}`
          }
        >
          Dashboard
        </NavLink>
        <NavLink
          to="/statistics"
          className={({ isActive }) =>
            `${styles.link} ${isActive ? styles.active : ""}`
          }
        >
          Statistics
        </NavLink>
      </nav>
    </header>
  );
}
