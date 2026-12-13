---
id: components/navbar
type: component
output: components/Navbar.tsx
imports:
  - styles/navbar
exports:
  - name: Navbar
    kind: component
    props: {}
---

# Navigation Bar

Navigation shown on every page.
- A header element with the navbar class.
- A span with the brand class and the text "Task Manager".
- A nav element with the links class and the aria-label "Main".
- Two NavLink elements from react-router-dom: "Dashboard" to "/" and "Statistics" to
  "/statistics". The Dashboard link uses the end attribute.
- Every link has the link class. The link of the current page adds the active class. Use
  the function form of the className property of NavLink, which receives isActive.
