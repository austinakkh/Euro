/** Calculates a payout after the result and gross profit have been established. */
export function calculateSalePayout(stakeCents: number, grossProfitCents: number, outcome: "win" | "tie" | "lose", winningFeePercent: number) {
  if (!Number.isSafeInteger(stakeCents) || stakeCents < 0 || !Number.isSafeInteger(grossProfitCents) || grossProfitCents < 0) {
    throw new Error("Stake and winning profit must be non-negative amounts in cents.");
  }
  if (!Number.isFinite(winningFeePercent) || winningFeePercent < 0 || winningFeePercent > 100) {
    throw new Error("အကောက်ကို 0 မှ 100 အတွင်း ထည့်သွင်းပါ။");
  }
  if (outcome !== "win" && outcome !== "tie" && outcome !== "lose") throw new Error("Invalid sale outcome.");
  if (outcome === "lose") return { feeCents: 0, netProfitCents: 0, payoutCents: 0 };
  if (outcome === "tie") return { feeCents: 0, netProfitCents: 0, payoutCents: stakeCents };
  const feeCents = Math.round(grossProfitCents * (winningFeePercent / 100));
  const netProfitCents = grossProfitCents - feeCents;
  const payoutCents = stakeCents + netProfitCents;
  if (!Number.isSafeInteger(payoutCents)) throw new Error("Payout amount is too large.");
  return { feeCents, netProfitCents, payoutCents };
}
