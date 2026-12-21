import { validateSaleUnits, validateSaleOdds } from "./salesDraft";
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
  | { kind: "deleteSlip" }
  | { kind: "deleteItem"; itemId: string }
  | { kind: "edit"; itemId: string; field: SlipField; value: string };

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
  const commission = field === "commission" ? Number(input) : item.commission;
  if (field === "commission" && (!/^\d+(\.\d+)?$/.test(input) || commission > 100)) {
    throw new Error("ကော်မရှင်ကို ၀ မှ ၁၀၀ အတွင်း ထည့်သွင်းပါ။");
  }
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
  if (!batch.items.some(item => item.id === change.itemId)) throw new Error("စလစ်စာရင်း ရှာမတွေ့ပါ။");
  const items = change.kind === "deleteItem"
    ? batch.items.filter(item => item.id !== change.itemId)
    : batch.items.map(item => item.id === change.itemId ? editItem(item, change) : item);
  if (!items.length) return null;
  const amount = amountCents(items);
  const paidCents = amount === amountCents(batch.items) ? batch.paidCents : Math.round(amount / 100) * 100;
  return { ...batch, items, paidCents };
}
