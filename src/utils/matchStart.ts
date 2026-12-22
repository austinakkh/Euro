import type { Match } from "../types/match";

/** Match dates/times are local wall-clock values, not UTC schedule dates. */
export function matchStartTime(match: Match): number | null {
  const date = match.matchDate || match.scheduleDate;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}(:\d{2})?$/.test(match.time)) return null;
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute, second = 0] = match.time.split(":").map(Number);
  if (hour > 23 || minute > 59 || second > 59) return null;
  const start = new Date(year, month - 1, day, hour, minute, second);
  if (start.getFullYear() !== year || start.getMonth() !== month - 1 || start.getDate() !== day) return null;
  return start.getTime();
}
export function hasMatchStarted(match: Match, now: number): boolean {
  const start = matchStartTime(match);
  return start !== null && start <= now;
}
