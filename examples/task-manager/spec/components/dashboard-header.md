# Dashboard Header

Show the page title and the overall progress, styled with @styles/dashboard. It receives
one prop, statistics, a value of @models/statistics. Return these elements in a fragment,
without a wrapper element:
- Level-one heading: "My Tasks". The page around it lays it out, so it has no styling of its own.
- A summary paragraph showing the completed and total task counts in the
  form "1 of 3 tasks completed".
- A @components/progress-bar with the label "Completion".
