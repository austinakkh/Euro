import { useState } from "react";
import { Outlet } from "react-router-dom";

import TitleBar from "../components/TitleBar";
import Ribbon from "../components/ribbon/Ribbon";
import { scheduleService } from "../services/scheduleService";

export type MainLayoutContext = {
  scheduleDate: string;
};

export default function MainLayout() {
  const [scheduleDate, setScheduleDate] = useState(
    () => scheduleService.getLatest()?.date ?? ""
  );

  return (
    <div className="app-layout">
      <TitleBar />

      <Ribbon
        scheduleDate={scheduleDate}
        setScheduleDate={setScheduleDate}
      />

      <main className="main-workspace">
        <Outlet context={{ scheduleDate }} />
      </main>
    </div>
  );
}