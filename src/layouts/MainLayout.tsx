
import { Outlet } from "react-router-dom";

import TitleBar from "../components/TitleBar";
import Ribbon from "../components/ribbon/Ribbon";

export default function MainLayout() {
  return (
    <div className="app-layout">
      <TitleBar />

      <Ribbon />

      <main className="main-workspace">
        <Outlet />
      </main>
    </div>
  );
}
