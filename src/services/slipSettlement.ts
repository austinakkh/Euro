import type { Match } from "../types/match";
import type { TemporarySaleItem } from "../types/sales";
import { settleResult } from "./resultSettlement";

/** Actual amount: stake + commission + house gain/loss, with a fee on gains only. */
export function settleHouseLine(item: TemporarySaleItem, match?: Match) {
  const stakeCents = item.unitPrice !== undefined
    ? Math.round(item.units * item.unitPrice * 100)
    : item.commission < 100 ? Math.round(item.payment * 100 / (1 - item.commission / 100)) : undefined;
  if (stakeCents === undefined || !Number.isSafeInteger(stakeCents) || stakeCents < 0) return undefined;
  const result = settleResult(item, match, stakeCents);
  if (!result) return undefined;
  const commissionCents = Math.round(stakeCents * item.commission / 100);
  const gainCents = Math.round(stakeCents * result.housePercent / 100);
  if (gainCents > 0 && item.winningFeePercent === undefined) {
    return { housePercent: result.housePercent, winLoseCents: undefined };
  }
  const fee = item.winningFeePercent;
  if (gainCents > 0 && (fee === undefined || !Number.isFinite(fee) || fee < 0 || fee > 100)) return undefined;
  const feeCents = gainCents > 0 ? Math.round(gainCents * (fee ?? 0) / 100) : 0;
  const winLoseCents = stakeCents + commissionCents + gainCents - feeCents;
  return { housePercent: result.housePercent, winLoseCents: Number.isSafeInteger(winLoseCents) ? winLoseCents : undefined };
}

/** Sum actual line amounts; received cash is subtracted only from the balance. */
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
