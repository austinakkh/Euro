import { changeSlip, type SlipChange } from "./slips";
import type { SaleBalance, SavedSaleBatch, TemporarySaleItem } from "../types/sales";
import { matchService } from "./matchService";
import { identityService } from "./identityService";
import type { RecordIdentity } from "../types/identity";

const STORAGE_PREFIX = "euro_mock_saved_sales:";

function validateIdentity(value: RecordIdentity) {
  for (const field of ["operatorId", "operatorName", "machineId", "machineName"] as const) {
    if (value[field] !== undefined && typeof value[field] !== "string") throw new Error("Invalid saved record identity.");
  }
}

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
    const { batches, history } = readSchedule(date);
    const retained = batches.filter(batch => batch.paidCents !== undefined);
    if (retained.length === batches.length) continue;
    if (retained.length || history.length) writeSchedule(date, retained, history);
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

interface Revision extends RecordIdentity {
  before: SavedSaleBatch;
  changedAt: string;
  change: SlipChange | { kind: "lateSale" };
}

function writeSchedule(date: string, batches: SavedSaleBatch[], history: Revision[]) {
  // Commit active slips and their history in the same storage write.
  localStorage.setItem(STORAGE_PREFIX + date, JSON.stringify(history.length ? { batches, history } : batches));
}

function readSchedule(scheduleDate: string): { batches: SavedSaleBatch[]; history: Revision[] } {
  if (!scheduleDate) return { batches: [], history: [] };
  const raw = localStorage.getItem(STORAGE_PREFIX + scheduleDate);
  const stored: unknown = raw ? JSON.parse(raw) : [];
  const data = isRecord(stored) ? stored.batches : stored;
  const history = isRecord(stored) ? stored.history : [];
  if (!Array.isArray(history) || !Array.isArray(data)) throw new Error("Unable to read saved sales. No records were changed.");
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
  const batches = (data as SavedSaleBatch[]).map((batch, index) => ({
    ...batch, slipNumber: batch.slipNumber ?? index + 1,
  }));
  batches.forEach(validateIdentity);
  (history as Revision[]).forEach(validateIdentity);
  return { batches, history };
}

function getBySchedule(date: string) {
  return readSchedule(date).batches;
}

function getHistory() {
  const entries = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(STORAGE_PREFIX)) continue;
    const { batches, history } = readSchedule(key.slice(STORAGE_PREFIX.length));
    // The next revision's original is this revision's result.
    const latest = new Map(batches.map(batch => [batch.id, batch]));
    for (const revision of history.reverse()) {
      const { before } = revision;
      if (!before.items.length || !Number.isFinite(Date.parse(revision.changedAt))) throw new Error("Invalid slip history.");
      before.items.forEach(validateItem);
      if (revision.change.kind === "lateSale") {
        entries.push({ ...revision, after: undefined });
        continue;
      }
      entries.push({ ...revision, after: latest.get(before.id) });
      latest.set(before.id, before);
    }
  }
  return entries.sort((a, b) => b.changedAt.localeCompare(a.changedAt));
}

export type SlipRevision = ReturnType<typeof getHistory>[number];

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
  const actor = identityService.getActor();
  if (!scheduleDate || items.length === 0) throw new Error("သိမ်းဆည်းရန် အရောင်းစာရင်း မရှိပါ။");
  const paidCents = Math.round(Number(payment) * 100);
  if (!/^\d+(\.\d{1,2})?$/.test(payment.trim()) || !Number.isSafeInteger(paidCents)) {
    throw new Error("ပေးငွေကို မှန်ကန်စွာ ထည့်သွင်းပါ။");
  }
  const { batches: existing, history } = readSchedule(scheduleDate);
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
  const batch = { slipNumber, id: crypto.randomUUID(), scheduleDate, savedAt: new Date().toISOString(), paidCents, items: fresh, ...actor };
  const batches = [...existing, batch];
  const late = fresh.filter(item => matches.get(item.matchId)?.end);
  if (late.length) {
    const before: SavedSaleBatch = { ...batch, items: late };
    if (late.length !== fresh.length) delete before.paidCents;
    history.push({ before, change: { kind: "lateSale" }, changedAt: batch.savedAt, ...actor });
  }
  const balances = getBalances(batches);
  // One storage write commits the batch; UI clears drafts only after it succeeds.
  writeSchedule(scheduleDate, batches, history);
  return balances;
}

function revise(date: string, slipId: string, change: SlipChange, expected?: TemporarySaleItem) {
  const actor = identityService.getActor();
  const { batches, history } = readSchedule(date);
  const index = batches.findIndex(batch => batch.id === slipId);
  if (index < 0) throw new Error("စလစ် ရှာမတွေ့ပါ။");
  const before = batches[index];
  if (expected && JSON.stringify(before.items.find(item => item.id === expected.id)) !== JSON.stringify(expected)) {
    throw new Error("စာရင်းပြောင်းလဲထားပါသည်။ ပယ်ဖျက်ပြီး ပြန်လည်ကြည့်ရှုပါ။");
  }
  const updated = changeSlip(before, change);
  if (updated && JSON.stringify(updated) === JSON.stringify(before)) return batches;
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
  history.push({ before, change, changedAt: new Date().toISOString(), ...actor });
  writeSchedule(date, batches, history);
  return batches;
}

export const salesService = { getHistory, revise, clearLegacySales, getBySchedule, getBalances, save };

