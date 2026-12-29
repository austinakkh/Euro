import { matchService } from "./matchService";
import type { Match } from "../types/match";
import { salesService } from "./salesService";
import { DEFAULT_WINNING_FEE_PERCENT, discountService } from "./discountService";

const prefix = "euro_result_reports:";

function readCalculation(date: string, detail = false): { matches: string; winningFees: Map<string, number> } | undefined {
  const raw = localStorage.getItem(prefix + date);
  if (!raw) return undefined;
  try {
    const stored: unknown = JSON.parse(raw);
    // Legacy calculations recorded only the fixture snapshot.
    if (Array.isArray(stored)) return { matches: JSON.stringify(stored), winningFees: new Map() };
    if (!stored || typeof stored !== "object" || !("matches" in stored) || typeof stored.matches !== "string" ||
      !("winningFees" in stored) || !stored.winningFees || typeof stored.winningFees !== "object" || Array.isArray(stored.winningFees)) return undefined;
    const winningFees = new Map<string, number>();
    for (const [id, fee] of Object.entries(stored.winningFees)) {
      if (typeof fee !== "number" || !Number.isFinite(fee) || fee < 0 || fee > 100) return undefined;
      winningFees.set(id, fee);
    }
    if (detail && !winningFees.has("$CASH")) {
      const fee = "cashDetailFee" in stored ? stored.cashDetailFee : DEFAULT_WINNING_FEE_PERCENT;
      if (typeof fee !== "number" || !Number.isFinite(fee) || fee < 0 || fee > 100) return undefined;
      winningFees.set("$CASH", fee);
    }
    return { matches: stored.matches, winningFees };
  } catch { return undefined; }
}

export function getCalculatedWinningFees(date: string, detail = false): ReadonlyMap<string, number> {
  return readCalculation(date, detail)?.winningFees ?? new Map();
}

// A change to a fixture or score requires another Calculate click.
function snapshot(matches: Match[]) {
  return JSON.stringify(matches.sort((a, b) => a.id - b.id).map(match => [
    match.id, match.homeTeamId, match.awayTeamId, match.homeGoals, match.awayGoals,
  ]));
}

export function enableResultReports(date: string) {
  if (!date) throw new Error("အပတ်စဉ် ရွေးချယ်ပါ။");
  const matches = matchService.getAll();
  let changed = false;
  const prepared = matches.map(match => {
    if (match.scheduleDate !== date) return match;
    const homeGoals = match.homeGoals ?? 0;
    const awayGoals = match.awayGoals ?? 0;
    if (![homeGoals, awayGoals].every(value => Number.isSafeInteger(value) && value >= 0)) {
      throw new Error("ဂိုးအရေအတွက်ကို သုညနှင့်အထက် ကိန်းပြည့် ထည့်သွင်းပါ။");
    }
    // Earlier calculations also stored untouched rows as 0-0.
    const scoreEntered = match.scoreEntered ?? (homeGoals > 0 || awayGoals > 0);
    const end = match.end || scoreEntered;
    if (match.homeGoals === homeGoals && match.awayGoals === awayGoals && match.end === end) return match;
    changed = true;
    return { ...match, homeGoals, awayGoals, end, scoreEntered };
  });
  const accounts = new Set(salesService.getBySchedule(date).flatMap(slip => slip.items.map(item => item.accountId)));
  const winningFees: Record<string, number> = {};
  let cashDetailFee: number | undefined;
  for (const account of accounts) {
    const fee = discountService.getStored(account).discount;
    if (fee.trim() !== "") winningFees[account] = Number(fee);
    else if (account === "$CASH") cashDetailFee = DEFAULT_WINNING_FEE_PERCENT;
  }
  // Calculate confirms displayed scores and the account's currently configured fee.
  if (changed) matchService.saveAll(prepared);
  try {
    localStorage.setItem(prefix + date, JSON.stringify({
      matches: snapshot(prepared.filter(match => match.scheduleDate === date)), winningFees, cashDetailFee,
    }));
  } catch (error) {
    if (changed) matchService.saveAll(matches);
    throw error;
  }
}

export function hasCalculatedResults(date: string) {
  return localStorage.getItem(prefix + date) !== null;
}

export function firstPendingSchedule(dates: string[]) {
  const schedules = new Map(dates.map(date => [date, [] as Match[]]));
  for (const match of matchService.getAll()) schedules.get(match.scheduleDate)?.push(match);
  return dates.find(date => readCalculation(date)?.matches !== snapshot(schedules.get(date) ?? []));
}
