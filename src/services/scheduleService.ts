import type { Schedule } from "../types/schedule";

const STORAGE_KEY = "euro_mock_schedules";

function getAll(): Schedule[] {
  const saved = localStorage.getItem(STORAGE_KEY);

  const schedules: Schedule[] = saved
    ? JSON.parse(saved)
    : [];

  return schedules.sort(
    (a, b) => b.date.localeCompare(a.date)
  );
}

function getLatest(): Schedule | undefined {
  return getAll()[0];
}

function create(date: string): Schedule {
  if (!date) {
    throw new Error("အပတ်စဉ်ရက်စွဲ ရွေးချယ်ပါ။");
  }

  const schedules = getAll();

  if (schedules.some((item) => item.date === date)) {
    throw new Error(
      "ဤအပတ်စဉ် ရှိပြီးသားဖြစ်ပါသည်။"
    );
  }

  const newSchedule: Schedule = { date };

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([...schedules, newSchedule])
  );

  return newSchedule;
}

export const scheduleService = {
  getAll,
  getLatest,
  create,
};