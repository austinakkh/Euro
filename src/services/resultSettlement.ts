import type { Match } from "../types/match";
import type { TemporarySaleItem } from "../types/sales";
import { parseMatchOdds } from "../utils/matchOdds";
import { calculateSalePayout } from "./salePayout";

/** Report signs belong to the house; payout belongs to the customer. */
export function settleResult(item: TemporarySaleItem, match?: Match, stakeCents = Math.round(item.payment * 100)) {
  if (!match || match.homeGoals === undefined || match.awayGoals === undefined) return undefined;
  if (![match.homeGoals, match.awayGoals].every(n => Number.isSafeInteger(n) && n >= 0)) return undefined;
  try {
    const { line, adjustment } = parseMatchOdds(item.hdp);
    if (Math.abs(adjustment) > 100) return undefined;
    let difference: number;
    if (item.type === "Body") {
      if (item.teamId !== match.homeTeamId && item.teamId !== match.awayTeamId) return undefined;
      // The saved direction preserves the upper/lower side at bet entry.
      const selectedDifference = item.teamId === match.homeTeamId
        ? match.homeGoals - match.awayGoals : match.awayGoals - match.homeGoals;
      difference = item.direction === "up" ? selectedDifference : -selectedDifference;
    } else {
      difference = match.homeGoals + match.awayGoals;
    }
    const upperPercent = difference > line ? 100 : difference < line ? -100 : adjustment;
    const gamblerPercent = item.direction === "up" ? upperPercent : -upperPercent;
    const housePercent = gamblerPercent === 0 ? 0 : -gamblerPercent;
    if (!Number.isSafeInteger(stakeCents) || stakeCents < 0) return undefined;
    if (gamblerPercent <= 0) {
      return { housePercent, payoutCents: stakeCents - Math.round(stakeCents * -gamblerPercent / 100), feeCents: 0 };
    }
    // Legacy entries without a captured fee cannot be priced using today's fee.
    if (item.winningFeePercent === undefined) return { housePercent, payoutCents: undefined, feeCents: undefined };
    const profitCents = Math.round(stakeCents * gamblerPercent / 100);
    const payout = calculateSalePayout(stakeCents, profitCents, "win", item.winningFeePercent);
    return { housePercent, payoutCents: payout.payoutCents, feeCents: payout.feeCents };
  } catch {
    return undefined;
  }
}
