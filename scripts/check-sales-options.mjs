import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
const storage = new Map();
const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)) };
function load(filename) {
  const absolute = path.resolve(filename);
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(absolute, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, localStorage, require: name => name.endsWith(".css") ? {} :
    name.startsWith(".") ? load(path.resolve(path.dirname(absolute), name + ".ts")) : require(name) }, { filename: absolute });
  return module.exports;
}
const { getSalesOptions, saveSalesOptions } = load("src/services/salesOptions.ts");
assert.equal(getSalesOptions().printAfterSave, false);
assert.equal(getSalesOptions().hideByTime, false);
saveSalesOptions({ printAfterSave: true, hideByTime: true });
assert.equal(getSalesOptions().printAfterSave, true);
assert.equal(getSalesOptions().hideByTime, true);
localStorage.setItem("euro_ui_sales_options_v1", "bad json");
assert.equal(getSalesOptions().hideByTime, false);
localStorage.setItem("euro_ui_sales_options_v1", JSON.stringify({ printAfterSave: "true", hideByTime: 1 }));
assert.equal(getSalesOptions().printAfterSave, false);
assert.equal(getSalesOptions().hideByTime, false);

const { hasMatchStarted, matchStartTime } = load("src/utils/matchStart.ts");
const match = { matchDate: "2026-12-22", scheduleDate: "2026-12-21", time: "20:30" };
const kickoff = new Date(2026, 11, 22, 20, 30).getTime();
assert.equal(matchStartTime(match), kickoff);
assert.equal(hasMatchStarted(match, kickoff - 1), false);
assert.equal(hasMatchStarted(match, kickoff), true);
assert.equal(hasMatchStarted(match, kickoff + 1), true);
assert.equal(hasMatchStarted({ ...match, matchDate: undefined }, kickoff - 1), true);
assert.equal(hasMatchStarted({ ...match, matchDate: "2026-02-30" }, kickoff), false);
assert.equal(hasMatchStarted({ ...match, time: "25:30" }, kickoff), false);
assert.equal(hasMatchStarted({ ...match, time: "" }, kickoff), false);
const midnight = new Date(2026, 11, 23).getTime();
assert.equal(hasMatchStarted({ ...match, matchDate: "2026-12-23", time: "00:00" }, midnight - 1), false);
assert.equal(hasMatchStarted({ ...match, matchDate: "2026-12-23", time: "00:00" }, midnight), true);

const { SaleReceipt } = load("src/components/sales/SaleReceipt.tsx");
const batch = { id: "demo", slipNumber: 130, scheduleDate: "2026-12-22", savedAt: new Date(2026, 11, 22, 20, 35).toISOString(), items: [
  { id: "1", accountId: "customer", type: "Body", teamName: "မြန်မာအသင်း", matchName: "A vs B", hdp: "0(-80)", units: 150 },
  { id: "2", accountId: "customer", type: "Over", teamName: "Over", matchName: "C vs D", hdp: "2(-50)", units: 150 },
] };
const html = renderToStaticMarkup(createElement(SaleReceipt, { batch, accounts: [{ id: "customer", name: "kzh" }] }));
for (const expected of ["EURO", "kzh", "22/12/2026", "Slip: ", "130", "Copy[1]", "Host[—]", "မြန်မာအသင်း", "[*]", "[O]", "0(-80)", "2(-50)", "Total Units", "300", "Thank You."]) assert.ok(html.includes(expected), expected);
console.log("Sale option persistence, kickoff/invalid-date/midnight filtering and receipt content checks passed.");

const { printerDefaults, savePrinterSettings, readPrinterSettings } = load("src/services/printerSettings.ts");
const settings = printerDefaults();
settings.company = "My Club";
settings.slots[0].size = 22;
settings.slots[4].field = "None";
assert.equal(readPrinterSettings(), null);
savePrinterSettings(settings);
assert.equal(readPrinterSettings().company, "My Club");
assert.throws(() => savePrinterSettings({ ...settings, width: 0 }));
const configured = renderToStaticMarkup(createElement(SaleReceipt, { batch, accounts: [] }));
for (const part of ["My Club", "font-size:22px", "width:50mm", "margin-left:10mm", "margin-top:10mm", "Total Units"]) assert.ok(configured.includes(part), part);
assert.ok(!configured.includes("Copy[1]"));
console.log("Printer settings and customized receipt passed.");
