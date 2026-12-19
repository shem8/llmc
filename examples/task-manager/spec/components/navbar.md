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
- A header element.
- A span with the text "Task Manager".
- A nav element with the aria-label "Main".
- Two NavLink elements from react-router-dom: "Dashboard" to "/" and "Statistics" to
  "/statistics". The Dashboard link uses the end attribute.
- The link of the current page is shown as active. Use the function form of the className
  property of NavLink, which receives isActive.
