import type { Match } from "../types/match";
import type { TemporarySaleItem } from "../types/sales";
import { settleResult } from "./resultSettlement";

/** One signed house result, shared by detail and slip/customer summaries. */
export function settleHouseLine(item: TemporarySaleItem, match?: Match) {
  const stakeCents = item.unitPrice !== undefined
    ? Math.round(item.units * item.unitPrice * 100)
    : item.commission < 100 ? Math.round(item.payment * 100 / (1 - item.commission / 100)) : undefined;
  if (stakeCents === undefined || !Number.isSafeInteger(stakeCents) || stakeCents < 0) return undefined;
  const result = settleResult(item, match, stakeCents);
  if (!result) return undefined;
  if (result.payoutCents === undefined) return { housePercent: result.housePercent, winLoseCents: undefined };
  const commissionCents = Math.round(stakeCents * item.commission / 100);
  const winLoseCents = stakeCents - result.payoutCents - commissionCents;
  return { housePercent: result.housePercent, winLoseCents: Number.isSafeInteger(winLoseCents) ? winLoseCents : undefined };
}

/** Net house result includes each line's commission; received cash is separate. */
export function settleSlip(items: TemporarySaleItem[], matches: Map<number, Match>, scheduleDate: string, paidCents?: number) {
  let winLoseCents = 0;
  for (const item of items) {
    const match = matches.get(item.matchId);
    const result = settleHouseLine(item, match?.scheduleDate === scheduleDate ? match : undefined);
    if (result?.winLoseCents === undefined) return undefined;
    winLoseCents += result.winLoseCents;
    if (!Number.isSafeInteger(winLoseCents)) return undefined;
  }
  const balanceCents = paidCents === undefined ? undefined : winLoseCents - paidCents;
  return { winLoseCents, balanceCents: Number.isSafeInteger(balanceCents) ? balanceCents : undefined };
}
