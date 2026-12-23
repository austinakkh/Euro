
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { salesService } from "./services/salesService";
import App from "./App";
import IdentityGate from "./components/IdentityGate";

import "./styles/global.css";
import "./styles/layout.css";
import "./styles/modals.css";

try {
  salesService.clearLegacySales();
} catch {
  console.error("Older sales could not be cleared. Check local sales storage.");
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <IdentityGate><App /></IdentityGate>
  </StrictMode>,
);
