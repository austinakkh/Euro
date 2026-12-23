
import { Goal } from "lucide-react";
import SessionBadge from "./SessionBadge";

export default function TitleBar() {
  return (
    <header className="title-bar">
      <div className="app-brand">
        <Goal
          size={26}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <span className="app-title">
        Soccer Management [CLIENT]
      </span>
      <SessionBadge />
    </header>
  );
}
