
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { salesService } from "./services/salesService";
import App from "./App";

import "./styles/global.css";
import "./styles/layout.css";

try {
  salesService.clearLegacySales();
} catch {
  console.error("Older sales could not be cleared. Check local sales storage.");
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
