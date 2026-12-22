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

const { firstPendingSchedule, enableResultReports } = load("src/services/resultReports.ts");
const { dailySales } = load("src/services/dailySales.ts");
const dates = ["2026-12-20", "2026-12-21"];
const match = { id: 1, scheduleDate: dates[0], homeTeamId: 1, awayTeamId: 2, homeGoals: 1, awayGoals: 0 };
localStorage.setItem("euro_mock_matches", JSON.stringify([match]));
assert.equal(firstPendingSchedule(dates), dates[0]);
assert.equal(dailySales(dates, new Map(), "").rows.length, 0);
enableResultReports(dates[0]);
assert.equal(firstPendingSchedule(dates), dates[1]);
enableResultReports(dates[1]);
assert.equal(firstPendingSchedule(dates), undefined);
localStorage.setItem("euro_mock_matches", JSON.stringify([{ ...match, awayGoals: 2 }]));
assert.equal(firstPendingSchedule(dates), dates[0]);
enableResultReports(dates[0]);
assert.equal(firstPendingSchedule(dates), undefined);
console.log("Report schedule checks passed.");

const body = { id: "b", accountId: "a", matchId: 1, matchName: "A -vs- B", teamName: "A",
  type: "Body", direction: "up", teamId: 1, units: 710000, unitPrice: 100, payment: 69580000,
  hdp: "1(0)", score: "0-0", odd: 1, commission: 2 };
const goal = { ...body, id: "g", type: "Under", direction: "down", teamId: null, teamName: "Under",
  units: 840000, payment: 82320000 };
function store(date, items, paidCents) {
  localStorage.setItem("euro_mock_saved_sales:" + date, JSON.stringify([
    { id: date, scheduleDate: date, savedAt: date, items, paidCents },
  ]));
}
store(dates[0], [body], 10000);
store(dates[1], [goal], 20000);
const names = new Map([["a", "A"]]);
const daily = dailySales(dates, names, "");
assert.equal(daily.rows.length, 1);
assert.deepEqual(Array.from(daily.rows[0]), ["A", "710,000", "71,000,000", "840,000", "84,000,000", "3,100,000.00", "151,900,000"]);
assert.equal(daily.summary.paid, "300");
assert.equal(daily.summary.balance, "151,899,700");
store(dates[1], [goal, { ...body, accountId: "b" }], 20000);
assert.equal(dailySales(dates, names, "").summary.paid, "300");
assert.equal(dailySales(dates, names, "a").summary.paid, "—");
console.log("Daily Sales totals and account filters passed.");
