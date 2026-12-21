import { useSchedule } from "../context/ScheduleContext";
import { Outlet } from "react-router-dom";

import TitleBar from "../components/TitleBar";
import Ribbon from "../components/ribbon/Ribbon";


export type MainLayoutContext = {
  scheduleDate: string;
};

export default function MainLayout() {
  const { scheduleDate, setScheduleDate, unitPrice, setUnitPrice } = useSchedule();

  return (
    <div className="app-layout">
      <TitleBar />

      <Ribbon
        scheduleDate={scheduleDate}
        setScheduleDate={setScheduleDate}
        unitPrice={unitPrice}
        setUnitPrice={setUnitPrice}
      />

      <main className="main-workspace">
        <Outlet context={{ scheduleDate }} />
      </main>
    </div>
  );
}

