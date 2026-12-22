import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { randomUUID } from "node:crypto";
import ts from "typescript";

// Run the actual TypeScript services against isolated in-memory browser storage.
const storage = new Map();
const localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
};
const cache = new Map();
function load(filename) {
  const absolute = path.resolve(filename);
  if (cache.has(absolute)) return cache.get(absolute).exports;
  const module = { exports: {} };
  cache.set(absolute, module);
  const code = ts.transpileModule(fs.readFileSync(absolute, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, {
    module, exports: module.exports, localStorage, crypto: { randomUUID },
    require: name => load(path.resolve(path.dirname(absolute), `${name}.ts`)),
  }, { filename: absolute });
  return module.exports;
}

const { discountService } = load("src/services/discountService.ts");
const { calculateSalePayment, createTemporarySaleItem } = load("src/services/salesDraft.ts");
const { calculateSalePayout } = load("src/services/salePayout.ts");
const { salesService } = load("src/services/salesService.ts");
discountService.save("$CASH", { bodyCommission: "2", goalCommission: "5", discount: "5" });
const settings = discountService.get("$CASH");
assert.equal(settings.bodyCommission, "2.00");
assert.equal(settings.goalCommission, "5.00");
assert.equal(settings.discount, "5.00");
assert.equal(calculateSalePayment("1000", "100", settings.bodyCommission), "98000.00");
assert.equal(calculateSalePayment("1000", "100", settings.goalCommission), "95000.00");
assert.equal(calculateSalePayment("1", "1", "2"), "0.98");
const match = { id: 1, scheduleDate: "2026-12-22", time: "12:00", homeTeamId: 1, awayTeamId: 2, hdp: "1(20)", overUnder: "2(-50)", end: false, close: false };
localStorage.setItem("euro_mock_matches", JSON.stringify([match]));
const item = createTemporarySaleItem({ match, kind: "Body", teamId: 1 }, "1000", "98000.00", id => `Team ${id}`, undefined, "$CASH", 2, 5);
item.unitPrice = 100;
salesService.save(match.scheduleDate, [item], "98000.00");
discountService.save("$CASH", { bodyCommission: "9", goalCommission: "8", discount: "10" });
const saved = salesService.getBySchedule(match.scheduleDate)[0];
assert.equal(saved.items[0].commission, 2);
assert.equal(saved.items[0].winningFeePercent, 5);
assert.equal(saved.paidCents, 9800000);
assert.equal(calculateSalePayout(10000000, 5000000, "win", 5).feeCents, 250000);
assert.equal(calculateSalePayout(10000000, 2000000, "win", 5).netProfitCents, 1900000);
assert.equal(calculateSalePayout(10000000, 10000000, "win", 5).netProfitCents, 9500000);
assert.equal(calculateSalePayout(10000000, 0, "tie", 5).payoutCents, 10000000);
assert.equal(calculateSalePayout(10000000, 0, "tie", 5).feeCents, 0);
assert.equal(calculateSalePayout(10000000, 0, "lose", 5).payoutCents, 0);
assert.equal(calculateSalePayout(10000000, 0, "lose", 5).feeCents, 0);
assert.equal(calculateSalePayout(100, 1, "win", 5).payoutCents, 101);
assert.throws(() => calculateSalePayout(100, 10, "win", 101));
assert.throws(() => calculateSalePayout(100, 10, "win", -1));
const invalid = { ...saved.items[0], winningFeePercent: -1 };
const before = localStorage.getItem(`euro_mock_saved_sales:${match.scheduleDate}`);
assert.throws(() => salesService.save(match.scheduleDate, [invalid], "98000.00"));
assert.equal(localStorage.getItem(`euro_mock_saved_sales:${match.scheduleDate}`), before);
// Older records without the new snapshot remain readable; do not invent a rate.
delete saved.items[0].winningFeePercent;
localStorage.setItem(`euro_mock_saved_sales:${match.scheduleDate}`, JSON.stringify([saved]));
assert.equal(salesService.getBySchedule(match.scheduleDate)[0].items[0].winningFeePercent, undefined);
console.log("Commission settings, entry deductions, saved rates, winning fees, tie/loss payouts and legacy compatibility passed.");
