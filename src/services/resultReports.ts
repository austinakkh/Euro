import { matchService } from "./matchService";
import type { Match } from "../types/match";

const prefix = "euro_result_reports:";

// A change to a fixture or score requires another Calculate click.
function snapshot(matches: Match[]) {
  return JSON.stringify(matches.sort((a, b) => a.id - b.id).map(match => [
    match.id, match.homeTeamId, match.awayTeamId, match.homeGoals, match.awayGoals,
  ]));
}

export function enableResultReports(date: string) {
  if (!date) throw new Error("အပတ်စဉ် ရွေးချယ်ပါ။");
  localStorage.setItem(prefix + date, snapshot(matchService.getBySchedule(date)));
}

export function firstPendingSchedule(dates: string[]) {
  const schedules = new Map(dates.map(date => [date, [] as Match[]]));
  for (const match of matchService.getAll()) schedules.get(match.scheduleDate)?.push(match);
  return dates.find(date => localStorage.getItem(prefix + date) !== snapshot(schedules.get(date) ?? []));
}
