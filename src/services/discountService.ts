import { customerService } from "./customerService";
export interface DiscountSettings {
  bodyCommission: string;
  goalCommission: string;
  /** အကောက်: percentage deducted from winning profit only, never entry payment. */
  discount: string;
}

export const DEFAULT_WINNING_FEE_PERCENT = 5;
const STORAGE_KEY = "euro_mock_discounts";
export function getDiscountAccounts() {
  return [{ id: "$CASH", name: "$CASH" }, ...customerService.getAll().map(({ id, name }) => ({ id, name }))];
}
const EMPTY: DiscountSettings = { bodyCommission: "0", goalCommission: "0", discount: "" };

function commissionRate(value: string) {
  return Number(value) === 0 ? "0" : Number(value).toFixed(2);
}

function validate(settings: DiscountSettings) {
  for (const value of [settings.bodyCommission, settings.goalCommission]) {
    if (value.trim() === "") continue;
    if (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100) {
      throw new Error("Enter a valid commission / discount percentage from 0 to 100.");
    }
  }
  if (settings.discount.trim() !== "" && (!Number.isFinite(Number(settings.discount)) || Number(settings.discount) < 0 || Number(settings.discount) > 100)) {
    throw new Error("Enter a valid discount percentage from 0 to 100.");
  }
}

function getStored(accountId: string): DiscountSettings {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { ...EMPTY };
  const records: unknown = JSON.parse(raw);
  if (!records || typeof records !== "object" || Array.isArray(records)) throw new Error("Unable to read saved discounts.");
  const value: unknown = (records as Record<string, unknown>)[accountId];
  if (value === undefined) return { ...EMPTY };
  if (!value || typeof value !== "object" || !("bodyCommission" in value) || !("goalCommission" in value) || !("discount" in value) || typeof value.bodyCommission !== "string" || typeof value.goalCommission !== "string" || typeof value.discount !== "string") throw new Error("Unable to read saved discounts.");
  const settings = { bodyCommission: value.bodyCommission, goalCommission: value.goalCommission, discount: value.discount };
  validate(settings);
  if (Number(settings.bodyCommission) === 0) settings.bodyCommission = "0";
  if (Number(settings.goalCommission) === 0) settings.goalCommission = "0";
  return settings;
}

function get(accountId: string): DiscountSettings {
  const settings = getStored(accountId);
  if (accountId === "$CASH" && !settings.discount.trim()) {
    settings.discount = String(DEFAULT_WINNING_FEE_PERCENT);
  }
  return settings;
}

function save(accountId: string, settings: DiscountSettings) {
  if (!getDiscountAccounts().some(account => account.id === accountId)) throw new Error("Select an account first.");
  validate(settings);
  const raw = localStorage.getItem(STORAGE_KEY);
  const records: unknown = raw ? JSON.parse(raw) : {};
  if (!records || typeof records !== "object" || Array.isArray(records)) throw new Error("Unable to read saved discounts.");
  const normalized: DiscountSettings = {
    bodyCommission: commissionRate(settings.bodyCommission),
    goalCommission: commissionRate(settings.goalCommission),
    discount: settings.discount.trim() ? Number(settings.discount).toFixed(2) : "",
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...records, [accountId]: normalized }));
}

export const discountService = { get, getStored, save };


