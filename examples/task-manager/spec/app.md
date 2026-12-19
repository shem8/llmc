---
imports: [styles/theme, styles/global, pages/dashboard, pages/statistics, components/navbar, state/task-store]
---
# Task Manager Application

Routes:
- / shows the Dashboard
- /statistics shows the Statistics page

Wrap the application with the task store provider.
Display the navigation bar on both pages, above the routes.
Use React Router for navigation.
Preserve shared task state during navigation.
Import global styles and theme.
Unknown routes redirect to the dashboard, replacing the history entry.
