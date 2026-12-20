# Task Manager Application

Include the styles of @styles/theme, then those of @styles/global.

Routes:
- / shows @pages/dashboard
- /statistics shows @pages/statistics

Wrap the application with the provider of @state/task-store.
Display @components/navbar on both pages, above the routes.
Use React Router for navigation.
Preserve shared task state during navigation.
Unknown routes redirect to the dashboard, replacing the history entry.
