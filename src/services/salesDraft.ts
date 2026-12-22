import type { SaleOddsDraft, SaleSelection, TemporarySaleItem } from "../types/sales";
import { formatMatchOdds } from "../utils/matchOdds";

export function formatSaleBalance(amount: string, payment: string): string {
  const paid = payment.trim() || "0";
  if (!/^\d+(\.\d{0,2})?$/.test(paid)) return "";
  const paidCents = Math.round(Number(paid) * 100);
  if (!Number.isSafeInteger(paidCents)) return "";
  return ((Math.round(Number(amount) * 100) - paidCents) / 100).toFixed(2);
}

export function getSaleOdds(selection: SaleSelection): SaleOddsDraft {
  const formatted = formatMatchOdds(selection.kind === "Body" ? selection.match.hdp : selection.match.overUnder);
  const parts = formatted.match(/^(\d+)\((-?\d+)\)$/)!;
  return { line: parts[1], adjustment: parts[2], odd: "1" };
}

export function validateSaleOdds(odds: SaleOddsDraft) {
  const formatted = formatMatchOdds(`${odds.line.trim()}(${odds.adjustment.trim()})`);
  if (!/^\d+(\.\d+)?$/.test(odds.odd.trim()) || !Number.isFinite(Number(odds.odd)) || Number(odds.odd) <= 0) throw new Error("Odd တန်ဖိုးကို သုညထက်ကြီးသော ကိန်း ထည့်သွင်းပါ။");
  return formatted;
}

export function validateSaleUnits(value: string): number {
  if (!/^\d+(\.\d+)?$/.test(value.trim()) || !Number.isFinite(Number(value)) || Number(value) <= 0) throw new Error("ယူနစ်ကို သုညထက်ကြီးသော ပမာဏ ထည့်သွင်းပါ။");
  return Number(value);
}

export function createTemporarySaleItem(selection: SaleSelection | null, unitsText: string, paymentText: string, teamName: (id: number) => string, odds?: SaleOddsDraft, accountId = "$CASH", commission = 0, winningFeePercent = 0): TemporarySaleItem {
  if (!selection) throw new Error("အသင်း ရွေးချယ်ပါ။");
  const { match, teamId, kind } = selection;
  if (!Number.isFinite(winningFeePercent) || winningFeePercent < 0 || winningFeePercent > 100) throw new Error("အကောက်ကို 0 မှ 100 အတွင်း ထည့်သွင်းပါ။");
  if (kind !== "Body" && kind !== "Over" && kind !== "Under") throw new Error("Invalid entry type.");
  if (kind === "Body" && teamId !== match.homeTeamId && teamId !== match.awayTeamId) throw new Error("အသင်း ရွေးချယ်မှု မမှန်ကန်ပါ။");
  const payment = Number(paymentText);
  const units = validateSaleUnits(unitsText);
  if (!/^\d+(\.\d{1,2})?$/.test(paymentText.trim()) || !Number.isFinite(payment) || payment < 0 || !Number.isSafeInteger(Math.round(payment * 100))) throw new Error("ပေးငွေကို သုည သို့မဟုတ် သုညထက်ကြီးသော ပမာဏ ထည့်သွင်းပါ။ (ဒဿမ ၂ နေရာအထိ)");
  const entryOdds = odds ?? getSaleOdds(selection);
  const hdp = validateSaleOdds(entryOdds);
  const favoriteId = match.homeFavorite !== false ? match.homeTeamId : match.awayTeamId;
  const direction = kind === "Over" || (kind === "Body" && teamId === favoriteId) ? "up" : "down";
  return { id: crypto.randomUUID(), accountId, matchId: match.id, teamId, matchName: `${teamName(match.homeTeamId)} -vs- ${teamName(match.awayTeamId)}`, teamName: kind === "Body" ? teamName(teamId as number) : kind, type: kind, direction, units, odd: Number(entryOdds.odd), payment, hdp, score: match.homeGoals === undefined && match.awayGoals === undefined ? "—" : `${match.homeGoals ?? 0}-${match.awayGoals ?? 0}`, commission, winningFeePercent };
}

export function calculateSalePayment(unitsText: string, unitPriceText: string, commissionText: string): string {
  const units = validateSaleUnits(unitsText);
  const unitPrice = Number(unitPriceText);
  const commission = Number(commissionText || "0");
  if (!/^\d+(\.\d{1,2})?$/.test(unitPriceText.trim()) || !Number.isFinite(unitPrice) || unitPrice <= 0) throw new Error("ယူနစ်ဈေး မမှန်ကန်ပါ။");
  if (!Number.isFinite(commission) || commission < 0 || commission > 100) throw new Error("ကော်မရှင်ကို 0 မှ 100 အတွင်း ထည့်သွင်းပါ။");
  const cents = Math.round(units * unitPrice * (1 - commission / 100) * 100);
  if (!Number.isSafeInteger(cents)) throw new Error("ပမာဏ အလွန်ကြီးနေပါသည်။");
  return (cents / 100).toFixed(2);
}

