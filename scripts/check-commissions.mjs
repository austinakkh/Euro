import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { randomUUID } from "node:crypto";
import ts from "typescript";

// Run the actual TypeScript services against isolated in-memory browser storage.
const storage = new Map();
const localStorage = {
  get length() { return storage.size; },
  key: index => [...storage.keys()][index] ?? null,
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
assert.equal(discountService.get("$CASH").bodyCommission, "0");
localStorage.setItem("euro_mock_discounts", JSON.stringify({
  "$CASH": { bodyCommission: "", goalCommission: " ", discount: "5" },
}));
assert.equal(discountService.get("$CASH").bodyCommission, "0");
assert.equal(discountService.get("$CASH").goalCommission, "0");
for (const discount of ["7.5", "0"]) {
  discountService.save("$CASH", { bodyCommission: "", goalCommission: "", discount });
  const saved = discountService.get("$CASH");
  assert.equal(saved.discount, Number(discount).toFixed(2));
  assert.equal(saved.bodyCommission, "0");
  assert.equal(saved.goalCommission, "0");
  assert.equal(calculateSalePayment("1000", "100", saved.bodyCommission), "100000.00");
}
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
const date = saved.scheduleDate;
const edit = { kind: "edit", itemId: item.id, field: "commission", value: "3" };
salesService.revise(date, saved.id, edit);
salesService.revise(date, saved.id, edit);
assert.throws(() => salesService.revise(date, saved.id, { ...edit, value: "101" }));
salesService.revise(date, saved.id, { ...edit, value: "4" });
salesService.revise(date, saved.id, { kind: "deleteSlip" });
assert.equal(salesService.getBySchedule(date).length, 0);
salesService.save(date, [item, { ...item, id: randomUUID() }], "100");
const next = salesService.getBySchedule(date)[0];
salesService.revise(date, next.id, { kind: "deleteItem", itemId: item.id });
const log = salesService.getHistory();
assert.equal(log.length, 4);
assert.equal(log[0].before.items.length, 2);
assert.equal(log[0].after.items.length, 1);
assert.equal(log[1].after, undefined);
assert.equal(log[1].before.items[0].commission, 4);
assert.equal(log[2].after.items[0].commission, 4);
assert.equal(log[2].before.items[0].commission, 3);
assert.equal(log[3].after.items[0].commission, 3);
assert.equal(log[3].before.items[0].commission, 2);
console.log("Slip history passed.");
const { customerService } = load("src/services/customerService.ts");
const customer = customerService.create({ name: "Test", phone: "", type: "customer" });
const oldSlip = log[0].after;
const reassigned = salesService.revise(date, next.id, { kind: "customer", accountId: customer.id })[0];
assert.equal(reassigned.items[0].accountId, customer.id);
assert.equal(reassigned.paidCents, oldSlip.paidCents);
assert.equal(salesService.getHistory()[0].before.items[0].accountId, "$CASH");
const detail = { kind: "detail", itemId: reassigned.items[0].id, values: {
  team: "2", units: "250", commission: "3", fee: "4", line: "2", adjustment: "-15", odd: "1.5",
} };
const changed = salesService.revise(date, next.id, detail)[0].items[0];
assert.equal(changed.teamName, "Team 2");
assert.equal(changed.direction, "down");
assert.equal(changed.payment, 24250);
assert.equal(changed.winningFeePercent, 4);
assert.equal(changed.hdp, "2(-15)");
assert.equal(changed.odd, 1.5);
salesService.revise(date, next.id, detail);
assert.throws(() => salesService.revise(date, next.id, { ...detail, values: { ...detail.values, fee: "101" } }));
assert.equal(salesService.getHistory().length, 6);
console.log("Customer and detail revisions passed.");

// Customer reassignment reprices saved lines and feeds Daily Sales directly.
const { dailySales } = load("src/services/dailySales.ts");
discountService.save(customer.id, { bodyCommission: "3", goalCommission: "7", discount: "9" });
const transferBody = { ...item, id: randomUUID(), commission: 0, payment: 100000 };
const transferGoal = { ...transferBody, id: randomUUID(), type: "Under", direction: "down", teamId: null };
salesService.save(date, [transferBody, transferGoal], "200000");
const transfer = salesService.getBySchedule(date).at(-1);
salesService.revise(date, transfer.id, { kind: "customer", accountId: customer.id });
const transferred = salesService.getBySchedule(date).find(slip => slip.id === transfer.id);
assert.equal(transferred.items[0].commission, 3);
assert.equal(transferred.items[0].payment, 97000);
assert.equal(transferred.items[1].commission, 7);
assert.equal(transferred.items[1].payment, 93000);
assert.equal(transferred.items[0].unitPrice, 100);
assert.equal(transferred.items[0].winningFeePercent, transferBody.winningFeePercent);
assert.equal(transferred.paidCents, 20000000);
const history = salesService.getHistory()[0];
assert.equal(history.before.items[0].payment, 100000);
assert.equal(history.after.items[0].payment, 97000);
const onlyTransfer = { operatorId: "transfer-test" };
// Isolate this slip in the report without changing the original received cash.
localStorage.setItem(`euro_mock_saved_sales:${date}`, JSON.stringify([{ ...transferred, ...onlyTransfer }]));
const dailyTransfer = dailySales([date], new Map([[customer.id, "Test"]]), customer.id, onlyTransfer);
assert.equal(dailyTransfer.rows[0][5], "10,000");
assert.equal(dailyTransfer.rows[0][6], "190,000");
assert.equal(dailyTransfer.summary.totals[5], "10,000");
assert.equal(dailyTransfer.summary.paid, "200,000");
const { changeSlip } = load("src/services/slips.ts");
discountService.save("$CASH", { bodyCommission: "", goalCommission: "0", discount: "5" });
const zeroSlip = changeSlip(transferred, { kind: "customer", accountId: "$CASH" });
for (const line of zeroSlip.items) {
  assert.equal(line.commission, 0);
  assert.equal(line.payment, 100000);
}
localStorage.setItem(`euro_mock_saved_sales:${date}`, JSON.stringify([zeroSlip]));
const zeroReport = dailySales([date], new Map(), "$CASH");
assert.equal(zeroReport.rows[0][5], "0");
assert.equal(zeroReport.rows[0][6], "200,000");
localStorage.setItem(`euro_mock_saved_sales:${date}`, JSON.stringify([{ ...transferred, ...onlyTransfer }]));
const legacyTransfer = changeSlip({ ...transfer, items: [{ ...transferBody, unitPrice: undefined }] },
  { kind: "customer", accountId: customer.id });
assert.equal(legacyTransfer.items[0].payment, 97000);
discountService.save(customer.id, { bodyCommission: "8", goalCommission: "8", discount: "9" });
assert.equal(changeSlip(transferred, { kind: "customer", accountId: customer.id }), transferred);
const beforeFailedTransfer = JSON.stringify([...storage]);
assert.throws(() => salesService.revise(date, transfer.id, { kind: "customer", accountId: "missing" }));
assert.equal(JSON.stringify([...storage]), beforeFailedTransfer);
assert.throws(() => changeSlip({ ...transfer, items: [{ ...transferBody, commission: 100, unitPrice: undefined, payment: 0 }] },
  { kind: "customer", accountId: customer.id }));
console.log("Customer transfer applies Body/Goal rates, updates Daily Sales, preserves cash/history and rejects unknown prices safely.");
