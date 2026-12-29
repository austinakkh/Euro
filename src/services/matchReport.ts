import type { Match } from "../types/match";
import type { SavedSaleBatch, TemporarySaleItem } from "../types/sales";

function side() {
  return { rows: [] as TemporarySaleItem[], total: 0, extra: 0 };
}

export function matchReport(match: Match, goals: boolean, batches: SavedSaleBatch[]) {
  const left = side();
  const right = side();
  for (const batch of batches) {
    if (batch.scheduleDate !== match.scheduleDate) continue;
    for (const item of batch.items) {
      if (item.matchId !== match.id) continue;
      let target;
      if (goals) {
        if (item.type === "Body") continue;
        target = item.type === "Over" ? left : right;
      } else {
        if (item.type !== "Body") continue;
        if (item.teamId === match.homeTeamId) target = left;
        else if (item.teamId === match.awayTeamId) target = right;
        else throw new Error("Sale team does not match the fixture.");
      }
      target.rows.push(item);
      target.total += item.units;
    }
  }
  left.extra = Math.max(0, left.total - right.total);
  right.extra = Math.max(0, right.total - left.total);
  return { left, right };
}
