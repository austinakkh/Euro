import { validateSaleUnits, validateSaleOdds } from "./salesDraft";
import { discountService, getDiscountAccounts } from "./discountService";
import { matchService } from "./matchService";
import type { TemporarySaleItem } from "../types/sales";
import type { SavedSaleBatch } from "../types/sales";

function amountCents(items: TemporarySaleItem[]) {
  return items.reduce((sum, item) => sum + Math.round(item.payment * 100), 0);
}

export function summarizeSlips(batches: SavedSaleBatch[]) {
  return batches.map((batch, index) => ({
    ...batch,
    number: batch.slipNumber ?? index + 1,
    accounts: [...new Set(batch.items.map(item => item.accountId))],
    units: batch.items.reduce((sum, item) => sum + item.units, 0),
    amountCents: amountCents(batch.items),
  })).reverse();
}

interface SlipAmounts {
  units: number;
  amountCents: number;
  paidCents?: number;
}

export function slipTotals(slips: ReturnType<typeof summarizeSlips>): SlipAmounts {
  const paidCents = slips.some(slip => slip.paidCents === undefined)
    ? undefined
    : slips.reduce((sum, slip) => sum + (slip.paidCents ?? 0), 0);
  return {
    units: slips.reduce((sum, slip) => sum + slip.units, 0),
    amountCents: slips.reduce((sum, slip) => sum + slip.amountCents, 0),
    paidCents,
  };
}

export type SlipField = "units" | "line" | "adjustment" | "commission";
export type SlipChange =
  | { kind: "customer"; accountId: string }
  | { kind: "detail"; itemId: string; values: DetailValues }
  | { kind: "deleteSlip" }
  | { kind: "deleteItem"; itemId: string }
  | { kind: "edit"; itemId: string; field: SlipField; value: string };

export type DetailValues = Record<SlipField | "team" | "fee" | "odd", string>;

export function teamChoices(date: string, item: TemporarySaleItem) {
  if (item.type !== "Body") return [
    { value: "Over", name: "Over", direction: "up", type: "Over", teamId: null },
    { value: "Under", name: "Under", direction: "down", type: "Under", teamId: null },
  ] as const;
  const match = matchService.getBySchedule(date).find(m => m.id === item.matchId);
  const names = item.matchName.split(" -vs- ");
  if (!match || names.length !== 2 || ![match.homeTeamId, match.awayTeamId].includes(item.teamId!)) {
    return [{ value: String(item.teamId), name: item.teamName, direction: item.direction, type: item.type, teamId: item.teamId }];
  }
  return [match.homeTeamId, match.awayTeamId].map((id, i) => ({
    value: String(id), name: names[i], type: item.type, teamId: id,
    direction: id === item.teamId ? item.direction : item.direction === "up" ? "down" as const : "up" as const,
  }));
}

function percent(value: string) {
  if (!/^\d+(\.\d+)?$/.test(value.trim()) || Number(value) > 100) {
    throw new Error("ရာခိုင်နှုန်းကို 0 မှ 100 အတွင်း ထည့်သွင်းပါ။");
  }
  return Number(value);
}

function editDetail(date: string, item: TemporarySaleItem, values: DetailValues): TemporarySaleItem {
  const choice = teamChoices(date, item).find(option => option.value === values.team);
  if (!choice) throw new Error("အသင်း ရွေးချယ်ပါ။");
  const next = reprice(item, validateSaleUnits(values.units), percent(values.commission));
  const fee = values.fee === "" && item.winningFeePercent === undefined ? undefined : percent(values.fee);
  return {
    ...next, type: choice.type, teamId: choice.teamId, teamName: choice.name, direction: choice.direction,
    hdp: validateSaleOdds(values), odd: Number(values.odd),
    winningFeePercent: fee,
  };
}

function editItem(item: TemporarySaleItem, { field, value }: Extract<SlipChange, { kind: "edit" }>) {
  const input = value.trim();
  if (field === "line" || field === "adjustment") {
    const [line, adjustment] = item.hdp.split(/[()]/);
    const hdp = validateSaleOdds({
      line: field === "line" ? input : line,
      adjustment: field === "adjustment" ? input : adjustment,
      odd: String(item.odd),
    });
    return { ...item, hdp };
  }
  const units = field === "units" ? validateSaleUnits(input) : item.units;
  const commission = field === "commission" ? percent(input) : item.commission;
  return reprice(item, units, commission);
}

function reprice(item: TemporarySaleItem, units: number, commission: number) {
  if (units === item.units && commission === item.commission) return item;

  // Old slips and manually priced rows only recorded their net line amount.
  const unitPrice = item.unitPrice ?? (item.commission < 100
    ? item.payment / (item.units * (1 - item.commission / 100)) : undefined);
  if (unitPrice === undefined && commission !== 100) {
    throw new Error("မူလယူနစ်ဈေး မရှိသဖြင့် ကော်မရှင် ပြောင်း၍ မရပါ။");
  }
  const cents = Math.round(units * (unitPrice ?? 0) * (1 - commission / 100) * 100);
  if (!Number.isSafeInteger(cents)) throw new Error("ပမာဏ အလွန်ကြီးနေပါသည်။");
  return { ...item, units, commission, unitPrice, payment: cents / 100 };
}

export function changeSlip(batch: SavedSaleBatch, change: SlipChange): SavedSaleBatch | null {
  if (change.kind === "deleteSlip") return null;
  if (change.kind === "customer") {
    if (!getDiscountAccounts().some(a => a.id === change.accountId)) throw new Error("ထိုးသား/ဒိုင် ရွေးချယ်ပါ။");
    if (batch.items.every(item => item.accountId === change.accountId)) return batch;
    const rates = discountService.get(change.accountId);
    return { ...batch, items: batch.items.map(item => {
      if (item.accountId === change.accountId) return item;
      const commission = Number((item.type === "Body" ? rates.bodyCommission : rates.goalCommission) || "0");
      return { ...reprice(item, item.units, commission), accountId: change.accountId };
    }) };
  }
  if (!batch.items.some(item => item.id === change.itemId)) throw new Error("စလစ်စာရင်း ရှာမတွေ့ပါ။");
  const items = change.kind === "deleteItem"
    ? batch.items.filter(item => item.id !== change.itemId)
    : batch.items.map(item => {
      if (item.id !== change.itemId) return item;
      return change.kind === "detail" ? editDetail(batch.scheduleDate, item, change.values) : editItem(item, change);
    });
  if (!items.length) return null;
  const amount = amountCents(items);
  const paidCents = amount === amountCents(batch.items) ? batch.paidCents : Math.round(amount / 100) * 100;
  return { ...batch, items, paidCents };
}
