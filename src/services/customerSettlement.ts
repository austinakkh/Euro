import type { Match } from "../types/match";
import type { TemporarySaleItem } from "../types/sales";
import { settleHouseLine } from "./slipSettlement";

export interface CustomerTotals {
  winCents: number;
  loseCents: number;
  paidCents: number | undefined;
  known: boolean;
}

/** Group actual amounts by the line's house outcome, including the original stake. */
export function addCustomerSlip(totals: Map<string, CustomerTotals>, items: TemporarySaleItem[],
  matches: Map<number, Match>, date: string, paidCents?: number) {
  const ids = new Set(items.map(item => item.accountId));
  for (const item of items) {
    const group = totals.get(item.accountId) ?? { winCents: 0, loseCents: 0, paidCents: 0, known: true };
    totals.set(item.accountId, group);
    const match = matches.get(item.matchId);
    const result = settleHouseLine(item, match?.scheduleDate === date ? match : undefined);
    if (result?.winLoseCents === undefined) group.known = false;
    else if (result.housePercent >= 0) group.winCents += result.winLoseCents;
    else group.loseCents += result.winLoseCents;
    if (!Number.isSafeInteger(group.winCents) || !Number.isSafeInteger(group.loseCents)) group.known = false;
  }
  for (const id of ids) {
    const group = totals.get(id)!;
    // The original cash payment belongs to a slip, with no split across customers.
    if (ids.size !== 1 || paidCents === undefined || group.paidCents === undefined) group.paidCents = undefined;
    else {
      group.paidCents += paidCents;
      if (!Number.isSafeInteger(group.paidCents)) group.paidCents = undefined;
    }
  }
}

export function customerBalance(group: CustomerTotals) {
  if (!group.known || group.paidCents === undefined) return undefined;
  const balance = group.winCents + group.loseCents - group.paidCents;
  return Number.isSafeInteger(balance) ? balance : undefined;
}
