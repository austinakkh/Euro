import type { Match } from "../types/match";
import type { TemporarySaleItem } from "../types/sales";
import { settleResult } from "./resultSettlement";

function grossStakeCents(item: TemporarySaleItem) {
  const stakeCents = item.unitPrice !== undefined
    ? Math.round(item.units * item.unitPrice * 100)
    : item.commission < 100 ? Math.round(item.payment * 100 / (1 - item.commission / 100)) : undefined;
  if (stakeCents === undefined || !Number.isSafeInteger(stakeCents) || stakeCents < 0) return undefined;
  return stakeCents;
}

/** Detail rows show only the net result, excluding principal on both sides. */
export function settleDetailLine(item: TemporarySaleItem, match?: Match) {
  const stake = grossStakeCents(item);
  if (stake === undefined) return undefined;
  const result = settleResult(item, match, stake);
  if (!result) return undefined;
  const { housePercent } = result;
  if (housePercent === 0) return { housePercent, winLoseCents: 0 };
  // Historical commission can recover the original stake, but $CASH settles commission-free.
  const commission = item.accountId === "$CASH" ? 0 : item.commission;
  if (!Number.isFinite(commission) || commission < 0 || commission > 100) return undefined;
  const amount = Math.round(stake * Math.abs(housePercent) / 100);
  let rate = commission;
  if (housePercent < 0) {
    if (item.winningFeePercent === undefined) return { housePercent, winLoseCents: undefined };
    rate = item.winningFeePercent - commission;
  }
  const net = amount - Math.round(amount * rate / 100);
  const signed = housePercent < 0 ? 0 - net : net;
  return { housePercent, winLoseCents: Number.isSafeInteger(signed) ? signed : undefined };
}

/** Bettor wins are negative and exclude returned principal. */
export function settleHouseLine(item: TemporarySaleItem, match?: Match) {
  const stakeCents = grossStakeCents(item);
  if (stakeCents === undefined) return undefined;
  const result = settleResult(item, match, stakeCents);
  if (!result) return undefined;
  if (result.housePercent < 0) {
    const { housePercent, payoutCents } = result;
    if (payoutCents === undefined) return { housePercent, winLoseCents: undefined };
    const netWin = payoutCents - stakeCents;
    // Full wins earn commission on net winnings, partial wins on the entire stake.
    const commissionBase = housePercent === -100 ? netWin : stakeCents;
    const amount = netWin + Math.round(commissionBase * item.commission / 100);
    return { housePercent, winLoseCents: Number.isSafeInteger(amount) ? 0 - amount : undefined };
  }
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
