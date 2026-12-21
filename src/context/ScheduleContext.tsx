import { createContext, useContext } from "react";

export const ScheduleContext = createContext<{
  scheduleDate: string;
  unitPrice: string;
  setUnitPrice: (value: string) => void;
  setScheduleDate: (date: string) => void;
} | null>(null);

export function useSchedule() {
  const context = useContext(ScheduleContext);
  if (!context) throw new Error("Schedule provider is missing.");
  return context;
}

