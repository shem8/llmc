// Compiler-owned entry point. Contains no application logic.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { {{component}} } from "{{specifier}}";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");
createRoot(root).render(
  <StrictMode>
    <{{component}} />
  </StrictMode>,
);
