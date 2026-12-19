---
imports: [styles/navbar]
---
# Navigation Bar

Navigation shown on every page. It takes no props.
- A header element.
- A span with the text "Task Manager".
- A nav element with the aria-label "Main".
- Two NavLink elements from react-router-dom: "Dashboard" to "/" and "Statistics" to
  "/statistics". The Dashboard link uses the end attribute.
- The link of the current page is shown as active. Use the function form of the className
  property of NavLink, which receives isActive.
