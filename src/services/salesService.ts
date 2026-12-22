import { changeSlip, type SlipChange } from "./slips";
import type { SaleBalance, SavedSaleBatch, TemporarySaleItem } from "../types/sales";
import { matchService } from "./matchService";

const STORAGE_PREFIX = "euro_mock_saved_sales:";

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function validateItem(value: unknown): asserts value is TemporarySaleItem {
  if (!isRecord(value) || typeof value.id !== "string" || !value.id || typeof value.accountId !== "string" || !value.accountId ||
    !Number.isSafeInteger(value.matchId) || typeof value.matchName !== "string" || typeof value.teamName !== "string" ||
    (value.type !== "Body" && value.type !== "Over" && value.type !== "Under") ||
    (value.direction !== "up" && value.direction !== "down") ||
    (value.type === "Body" ? !Number.isSafeInteger(value.teamId) : value.teamId !== null) ||
    typeof value.units !== "number" || !Number.isFinite(value.units) || value.units < 0 ||
    typeof value.payment !== "number" || !Number.isFinite(value.payment) || value.payment < 0 || !Number.isSafeInteger(Math.round(value.payment * 100)) ||
    typeof value.odd !== "number" || !Number.isFinite(value.odd) || value.odd <= 0 ||
    typeof value.commission !== "number" || !Number.isFinite(value.commission) || value.commission < 0 || value.commission > 100 ||
    typeof value.hdp !== "string" || typeof value.score !== "string") {
    throw new Error("Saved sale data is invalid. No records were changed.");
  }
  if ((value.type === "Over" && value.direction !== "up") || (value.type === "Under" && value.direction !== "down")) {
    throw new Error("Sale direction is invalid.");
  }
  if (value.winningFeePercent !== undefined && (typeof value.winningFeePercent !== "number" || !Number.isFinite(value.winningFeePercent) || value.winningFeePercent < 0 || value.winningFeePercent > 100)) {
    throw new Error("Invalid saved winning fee percentage. No records were changed.");
  }
}

// Pre-slip batches never stored the received payment. Remove only that format.
function clearLegacySales() {
  const marker = "euro_sales_slips_v1_initialized";
  if (localStorage.getItem(marker)) return;
  const keys = Object.keys(localStorage).filter(key => key.startsWith(STORAGE_PREFIX));
  for (const key of keys) {
    const date = key.slice(STORAGE_PREFIX.length);
    if (!date) continue;
    const batches = getBySchedule(date);
    const retained = batches.filter(batch => batch.paidCents !== undefined);
    if (retained.length === batches.length) continue;
    if (retained.length) localStorage.setItem(key, JSON.stringify(retained));
    else localStorage.removeItem(key);
  }
  localStorage.setItem(marker, "1");
}

// Remember removed numbers even when a schedule has no slips left.
const DELETED_NUMBER_PREFIX = "euro_highest_deleted_slip:";

function highestDeletedNumber(date: string) {
  const number = Number(localStorage.getItem(DELETED_NUMBER_PREFIX + date) ?? 0);
  if (!Number.isSafeInteger(number) || number < 0) throw new Error("Invalid slip number history.");
  return number;
}

function getBySchedule(scheduleDate: string): SavedSaleBatch[] {
  if (!scheduleDate) return [];
  const raw = localStorage.getItem(STORAGE_PREFIX + scheduleDate);
  const data: unknown = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(data)) throw new Error("Unable to read saved sales. No records were changed.");
  const ids = new Set<string>();
  for (const batch of data) {
    if (!isRecord(batch) || typeof batch.id !== "string" || batch.scheduleDate !== scheduleDate || typeof batch.savedAt !== "string" || !Array.isArray(batch.items) || batch.items.length === 0) throw new Error("Unable to read saved sales. No records were changed.");
    if (batch.slipNumber !== undefined && (typeof batch.slipNumber !== "number" || !Number.isSafeInteger(batch.slipNumber) || batch.slipNumber < 1)) throw new Error("Invalid saved slip number.");
    if (batch.paidCents !== undefined && (typeof batch.paidCents !== "number" || !Number.isSafeInteger(batch.paidCents) || batch.paidCents < 0)) throw new Error("Invalid saved payment.");
    for (const item of batch.items) {
      validateItem(item);
      if (ids.has(item.id)) throw new Error("Duplicate saved sale records. No records were changed.");
      ids.add(item.id);
    }
  }
  return (data as SavedSaleBatch[]).map((batch, index) => ({
    ...batch, slipNumber: batch.slipNumber ?? index + 1,
  }));
}

function getBalances(batches: SavedSaleBatch[]): Map<number, SaleBalance> {
  const balances = new Map<number, SaleBalance>();
  for (const batch of batches) {
    for (const item of batch.items) {
      const balance = balances.get(item.matchId) ?? { body: 0, goal: 0 };
      const field = item.type === "Body" ? "body" : "goal";
      balance[field] += item.direction === "up" ? item.units : -item.units;
      if (!Number.isFinite(balance[field])) throw new Error("Saved sales total is too large.");
      balances.set(item.matchId, balance);
    }
  }
  // Avoid display noise from binary floating-point arithmetic on decimal units.
  for (const balance of balances.values()) {
    balance.body = Number(balance.body.toFixed(8));
    balance.goal = Number(balance.goal.toFixed(8));
  }
  return balances;
}

function save(scheduleDate: string, items: TemporarySaleItem[], payment: string): Map<number, SaleBalance> {
  if (!scheduleDate || items.length === 0) throw new Error("သိမ်းဆည်းရန် အရောင်းစာရင်း မရှိပါ။");
  const paidCents = Math.round(Number(payment) * 100);
  if (!/^\d+(\.\d{1,2})?$/.test(payment.trim()) || !Number.isSafeInteger(paidCents)) {
    throw new Error("ပေးငွေကို မှန်ကန်စွာ ထည့်သွင်းပါ။");
  }
  const existing = getBySchedule(scheduleDate);
  const savedIds = new Set(existing.flatMap(batch => batch.items.map(item => item.id)));
  const inputIds = new Set<string>();
  const matches = new Map(matchService.getBySchedule(scheduleDate).map(match => [match.id, match]));
  const fresh: TemporarySaleItem[] = [];
  for (const item of items) {
    validateItem(item);
    if (item.units <= 0) throw new Error("ယူနစ်ကို သုညထက်ကြီးသော ပမာဏ ထည့်သွင်းပါ။");
    if (inputIds.has(item.id)) throw new Error("Duplicate temporary sale entry.");
    inputIds.add(item.id);
    if (savedIds.has(item.id)) continue;
    const match = matches.get(item.matchId);
    if (!match || (item.type === "Body" && item.teamId !== match.homeTeamId && item.teamId !== match.awayTeamId)) throw new Error("အရောင်းစာရင်း၏ ပွဲစဉ်ကို ရှာမတွေ့ပါ။");
    fresh.push({ ...item });
  }
  if (fresh.length === 0) return getBalances(existing);
  const highest = existing.reduce((max, batch) => Math.max(max, batch.slipNumber ?? 0), highestDeletedNumber(scheduleDate));
  const slipNumber = highest + 1;
  if (!Number.isSafeInteger(slipNumber)) throw new Error("Slip number limit reached.");
  const batches = [...existing, { slipNumber, id: crypto.randomUUID(), scheduleDate, savedAt: new Date().toISOString(), paidCents, items: fresh }];
  const balances = getBalances(batches);
  // One storage write commits the batch; UI clears drafts only after it succeeds.
  localStorage.setItem(STORAGE_PREFIX + scheduleDate, JSON.stringify(batches));
  return balances;
}

function revise(date: string, slipId: string, change: SlipChange) {
  const batches = getBySchedule(date);
  const index = batches.findIndex(batch => batch.id === slipId);
  if (index < 0) throw new Error("စလစ် ရှာမတွေ့ပါ။");
  const updated = changeSlip(batches[index], change);
  if (updated) {
    updated.items.forEach(validateItem);
    batches[index] = updated;
  } else {
    const removedNumber = batches[index].slipNumber ?? index + 1;
    if (removedNumber > highestDeletedNumber(date)) {
      localStorage.setItem(DELETED_NUMBER_PREFIX + date, String(removedNumber));
    }
    batches.splice(index, 1);
  }
  getBalances(batches);
  localStorage.setItem(STORAGE_PREFIX + date, JSON.stringify(batches));
  return batches;
}

export const salesService = { revise, clearLegacySales, getBySchedule, getBalances, save };

