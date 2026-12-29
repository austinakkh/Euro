import type { SavedSaleBatch, TemporarySaleItem } from "../types/sales";
import type { DetailValues } from "./slips";
import { parseMatchOdds } from "../utils/matchOdds";

export interface ChangeFilter {
  matchId: number;
  goals: boolean;
  account: string;
  allTimes: boolean;
  from: string;
  to: string;
}

export function salesChangeRows(batches: SavedSaleBatch[], filter: ChangeFilter) {
  const rows: { slipId: string; item: TemporarySaleItem }[] = [];
  for (const batch of batches) {
    if (!filter.allTimes) {
      const saved = new Date(batch.savedAt);
      const time = [saved.getHours(), saved.getMinutes(), saved.getSeconds()]
        .map(n => String(n).padStart(2, "0")).join(":");
      const from = filter.from.length === 5 ? filter.from + ":00" : filter.from;
      const to = filter.to.length === 5 ? filter.to + ":00" : filter.to;
      const inside = from <= to ? time >= from && time <= to : time >= from || time <= to;
      if (!inside) continue;
    }
    for (const item of batch.items) {
      if (item.matchId !== filter.matchId || (item.type !== "Body") !== filter.goals) continue;
      if (filter.account && filter.account !== item.accountId) continue;
      rows.push({ slipId: batch.id, item });
    }
  }
  return rows;
}

export function saleDetailValues(item: TemporarySaleItem): DetailValues {
  const { line, adjustment } = parseMatchOdds(item.hdp);
  return {
    team: String(item.teamId ?? item.type), units: String(item.units),
    line: String(line), adjustment: String(adjustment), odd: String(item.odd),
    fee: String(item.winningFeePercent ?? ""), commission: String(item.commission),
  };
}
