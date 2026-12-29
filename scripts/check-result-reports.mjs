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
{
  const { extraMessage, smsDraft } = load("src/utils/extraUnits.ts");
  const fixture = { time: "18:00:00", hdp: "0(-80)", overUnder: "3(60)" };
  const preview = extraMessage(fixture, "Fiorentina -Vs- Bologna", { body: 39300, goal: -164700 });
  assert.equal(preview, "[6:00 PM]\nFiorentina -Vs- Bologna\n[Body] = 39300(H)  [0(-80)H]\n[Goal] = 164700(U)  [3(60)]");
  const other = extraMessage({ ...fixture, homeFavorite: false }, "A -Vs- B", { body: -1, goal: 2 });
  assert.ok(other.includes("1(A)  [0(-80)A]") && other.includes("2(O)"));
  assert.equal(smsDraft(" +95 9-123 ", preview), "sms:+959123?body=" + encodeURIComponent(preview));
  assert.equal(smsDraft("123?body=other", preview), undefined);
}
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

{
  const { matchService } = load("src/services/matchService.ts");
  const blank = { ...match, end: false, homeGoals: undefined, awayGoals: undefined };
  matchService.saveAll([match, { ...blank, id: 2 }, { ...blank, id: 3 },
    { ...blank, id: 4, scheduleDate: dates[1], homeGoals: 2 }]);
  matchService.updateScore(2, "homeGoals", 0);
  for (let pass = 0; pass < 2; pass++) {
    enableResultReports(dates[0]);
    assert.deepEqual(Array.from(matchService.getAll(), row => row.end), [true, true, false, false]);
  }
  matchService.saveAll([{ ...match, awayGoals: 2 }]);
  enableResultReports(dates[0]);
}

const body = { id: "b", accountId: "a", matchId: 1, matchName: "A -vs- B", teamName: "A",
  type: "Body", direction: "up", teamId: 1, units: 710000, unitPrice: 100, payment: 69580000,
  hdp: "1(0)", score: "0-0", odd: 1, commission: 2 };
const goal = { ...body, id: "g", type: "Under", direction: "down", teamId: null, teamName: "Under",
  units: 840000, payment: 82320000 };
{
  const { matchReport } = load("src/services/matchReport.ts");
  const home = { ...body, units: 135850 };
  const away = { ...body, id: "away", teamId: 2, units: 96550, direction: "down" };
  const batches = [
    { scheduleDate: dates[0], items: [home, away, goal, { ...body, matchId: 2 }] },
    { scheduleDate: dates[1], items: [body] },
  ];
  const teams = matchReport(match, false, batches);
  assert.equal(teams.left.total, 135850);
  assert.equal(teams.right.total, 96550);
  assert.equal(teams.left.extra, 39300);
  assert.equal(teams.right.extra, 0);
  const goals = matchReport(match, true, batches);
  assert.equal(goals.left.rows.length, 0);
  assert.equal(goals.right.extra, goal.units);
  const tied = matchReport(match, false, [{ scheduleDate: dates[0], items: [home, { ...away, units: home.units }] }]);
  assert.equal(tied.left.extra + tied.right.extra, 0);
}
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
assert.deepEqual(Array.from(daily.rows[0]), ["A", "710,000", "71,000,000", "840,000", "84,000,000", "3,100,000", "151,900,000"]);
assert.equal(daily.summary.totals[5], "3,100,000");
assert.equal(daily.summary.paid, "300");
assert.equal(daily.summary.balance, "151,899,700");
store(dates[1], [goal, { ...body, accountId: "b" }], 20000);
assert.equal(dailySales(dates, names, "").summary.paid, "300");
assert.equal(dailySales(dates, names, "a").summary.paid, "—");
console.log("Daily Sales totals and account filters passed.");

const { settleResult } = load("src/services/resultSettlement.ts");
const { reportRows } = load("src/services/reportRows.ts");
const bettorRows = reportRows("bettor", dates, names, "a", 1, 100);
assert.equal(bettorRows.length, 2);
assert.deepEqual(Array.from(bettorRows[0].slice(2, 9)), ["A", "ဘော်ဒီ", "↑", "710000", "1(0)", "1.00", "2.00"]);
assert.equal(bettorRows[1][4], "↓");
assert.equal(reportRows("bettor", dates, names, "other", 1, 100).length, 0);
const bet = { ...body, units: 100, payment: 10000, hdp: "1(20)", winningFeePercent: 5 };
const fixture = { ...match, homeGoals: 1, awayGoals: 0 };
const lower = { ...bet, id: "lower", direction: "down", teamId: 2 };
function check(item, goals, percent, payout, fee = 0) {
  const result = settleResult(item, { ...fixture, ...goals });
  assert.equal(result.housePercent, percent);
  assert.equal(result.payoutCents, payout * 100);
  assert.equal(result.feeCents, fee * 100);
}
check(bet, {}, -20, 11900, 100);
check({ ...bet, odd: 2 }, {}, -20, 11900, 100);
check(lower, {}, 20, 8000);
check(bet, { homeGoals: 0 }, 100, 0);
check(lower, { homeGoals: 0 }, -100, 19500, 500);
check(bet, { homeGoals: 2 }, -100, 19500, 500);
check(lower, { homeGoals: 2 }, 100, 0);
check({ ...bet, hdp: "1(-20)" }, {}, 20, 8000);
check({ ...lower, hdp: "1(-20)" }, {}, -20, 11900, 100);
check({ ...bet, hdp: "1(0)" }, { homeGoals: 2, awayGoals: 1 }, 0, 10000);
check({ ...lower, hdp: "1(0)" }, { homeGoals: 2, awayGoals: 1 }, 0, 10000);
check({ ...bet, type: "Over", teamId: null }, {}, -20, 11900, 100);
check({ ...lower, type: "Under", teamId: null }, {}, 20, 8000);
check({ ...bet, type: "Over", teamId: null, hdp: "1(-20)" }, {}, 20, 8000);
check({ ...lower, type: "Under", teamId: null, hdp: "1(-20)" }, {}, -20, 11900, 100);
check({ ...bet, commission: 50 }, {}, -20, 11900, 100);
check({ ...bet, winningFeePercent: 0 }, {}, -20, 12000);
check({ ...bet, teamId: 2 }, { homeGoals: 0, awayGoals: 1, homeFavorite: false }, -20, 11900, 100);
assert.equal(settleResult(bet), undefined);
assert.equal(settleResult(bet, { ...fixture, homeGoals: undefined }), undefined);
assert.equal(settleResult({ ...bet, winningFeePercent: undefined }, fixture).payoutCents, undefined);
localStorage.setItem("euro_mock_matches", JSON.stringify([fixture]));
store(dates[0], [bet, lower], 2000000);
const detailRows = reportRows(0, [dates[0]], names, "", 1, 100);
assert.equal(detailRows[0][5], "-20%");
assert.equal(detailRows[0][7], "-1940.00");
assert.equal(detailRows[1][5], "20%");
assert.equal(detailRows[1][7], "1960.00");
assert.equal(reportRows(0, [dates[0]], names, "other", 1, 100).length, 0);
assert.equal(reportRows(0, [dates[0]], names, "", 2, 100).length, 0);
console.log("House percentages, customer payouts, saved fees and report rows passed.");

const { detailReportPrint, detailPrintWidths } = load("src/services/detailReportPrint.ts");
const printed = detailReportPrint(Array(11).fill("Column"), detailRows, "Term");
assert.equal(printed.rows[0][7], "-1,940");
assert.equal(printed.rows[0][9], "1.00");
assert.equal(printed.detailPrint.total, "20");
assert.equal(detailRows[0][7], "-1940.00");
assert.equal(detailPrintWidths.reduce((sum, width) => sum + width, 0), 100);
assert.equal(detailReportPrint([], [], "").detailPrint.total, "0");
assert.equal(detailReportPrint([], [["", "", "", "", "", "", "1", "—"]], "").detailPrint.total, "—");
console.log("Detail print formatting, totals and original-row preservation passed.");

const { matchService } = load("src/services/matchService.ts");
storage.clear();
const input = { scheduleDate: dates[0], matchDate: dates[0], time: "12:00:00", homeTeamId: 1, awayTeamId: 2,
  hdp: "1(20)", overUnder: "2(0)", end: false, close: false };
const original = matchService.create(input);
const beforeConflict = JSON.stringify([...storage]);
for (const [homeTeamId, awayTeamId] of [[1, 3], [3, 1], [2, 3], [3, 2], [2, 1]]) {
  assert.throws(() => matchService.create({ ...input, homeTeamId, awayTeamId, time: "18:00:00", matchDate: dates[1] }));
  assert.equal(JSON.stringify([...storage]), beforeConflict);
}
assert.equal(matchService.update({ ...original, time: "13:00:00" }).id, original.id);
const other = matchService.create({ ...input, homeTeamId: 3, awayTeamId: 4 });
const beforeEdit = JSON.stringify([...storage]);
assert.throws(() => matchService.update({ ...other, homeTeamId: 2 }));
assert.equal(JSON.stringify([...storage]), beforeEdit);
const nextSchedule = matchService.create({ ...input, scheduleDate: dates[1], matchDate: dates[1] });
assert.notEqual(nextSchedule.id, original.id);
assert.throws(() => matchService.update({ ...nextSchedule, scheduleDate: dates[0] }));
assert.equal(matchService.getAll().length, 3);
matchService.remove(original.id);
assert.doesNotThrow(() => matchService.create(input));
console.log("Schedule team uniqueness, rejected-write safety, editing and team reuse passed.");

const { formatMatchOdds, parseMatchOdds } = load("src/utils/matchOdds.ts");
for (const input of ["-70", "(-70)", "0(-70)", " 0 ( -70 ) "]) {
  assert.equal(formatMatchOdds(input), "0(-70)");
  assert.equal(parseMatchOdds(input).line, 0);
  assert.equal(parseMatchOdds(input).adjustment, -70);
}
assert.equal(formatMatchOdds("+20"), "0(20)");
assert.equal(formatMatchOdds("1-70"), "1(-70)");
assert.equal(formatMatchOdds("0(0)"), "0(0)");
for (const bad of ["", "--70", "(-)", "1.5(-70)", "1(-70", "abc"]) assert.throws(() => formatMatchOdds(bad));
const editable = matchService.getAll()[0];
matchService.updateField(editable.id, "hdp", "-70");
matchService.updateField(editable.id, "overUnder", "(-70)");
assert.equal(matchService.getAll()[0].hdp, "0(-70)");
assert.equal(matchService.getAll()[0].overUnder, "0(-70)");
const { getSaleOdds } = load("src/services/salesDraft.ts");
const odds = getSaleOdds({ match: { ...fixture, hdp: "(-70)" }, kind: "Body", teamId: 1 });
assert.equal(odds.line, "0");
assert.equal(odds.adjustment, "-70");
check({ ...bet, hdp: "(-70)" }, { homeGoals: 0 }, 70, 3000);
check({ ...lower, hdp: "(-70)" }, { homeGoals: 0 }, -70, 16650, 350);
console.log("Signed odds input, explicit zero-line formatting, inline saves and settlement passed.");

const { paginateReportRows } = load("src/services/reportPagination.ts");
assert.equal(paginateReportRows([], 100, 150, 20).length, 1);
const reportPages = paginateReportRows(Array(100).fill(25), 900, 1000, 50);
assert.equal(reportPages.length, 3);
assert.equal(reportPages[0].start, 0);
assert.equal(reportPages.at(-1).end, 100);
assert.equal(reportPages.filter(page => page.footer).length, 1);
assert.equal(reportPages.at(-1).footer, true);
const wrapped = [20, 60, 30, 80, 25, 100, 15, 10, 55, 20];
for (const heights of [wrapped, Array(39).fill(25), Array(80).fill(25)]) {
  const pages = paginateReportRows(heights, 900, 1000, 80);
  let nextStart = 0;
  for (const [index, page] of pages.entries()) {
    assert.equal(page.start, nextStart);
    assert.ok(heights.slice(page.start, page.end).reduce((sum, height) => sum + height, 0) + (page.footer ? 80 : 0) <= (index ? 1000 : 900));
    nextStart = page.end;
  }
  assert.equal(nextStart, heights.length);
}
console.log("Multi-page ranges, wrapped row heights, footer capacity and row preservation passed.");

const { winLoseReportPrint } = load("src/services/winLoseReportPrint.ts");
const winLoseSource = { title: "လက်ငင်းအလျှော်စာရင်း", subtitle: "Term", columns: Array(8).fill("Column"),
  rows: [["1", "date", "42", "name", "-5320.00", "2000.00", "-7320.00", "—"],
    ["2", "date", "43", "name", "12000.25", "0.00", "12000.25", "—"]] };
const footerReport = winLoseReportPrint(winLoseSource);
assert.equal(footerReport.title, winLoseSource.title);
assert.equal(footerReport.tableFooter.totals[4], "6,680.25");
assert.equal(footerReport.tableFooter.totals[5], "2,000");
assert.equal(footerReport.tableFooter.totals[6], "4,680.25");
assert.equal(footerReport.tableFooter.totals[7], "");
assert.equal(footerReport.tableFooter.label, "Report Footer");
assert.equal(footerReport.rows[0][5], "2,000");
assert.equal(footerReport.rows[1][5], "0");
assert.equal(winLoseSource.rows[0][5], "2000.00");
const fractionalPayments = winLoseReportPrint({ ...winLoseSource,
  rows: [["1", "date", "42", "name", "0", "100.25", "0", ""],
    ["2", "date", "43", "name", "0", "100.25", "0", ""]] });
assert.equal(fractionalPayments.rows[0][5], "100");
assert.equal(fractionalPayments.tableFooter.totals[5], "201");
assert.equal(winLoseReportPrint({ ...winLoseSource, rows: [] }).tableFooter.totals[4], "0");
assert.equal(winLoseReportPrint({ ...winLoseSource, rows: [["", "", "", "", "—", "1.00", "—", ""]] }).tableFooter.totals[4], "—");
console.log("Win Lose footer totals, unavailable values and original-row preservation passed.");

const { settleSlip } = load("src/services/slipSettlement.ts");
const fullWinMatch = { ...fixture, homeGoals: 2, awayGoals: 0 };
const matchMap = new Map([[1, fullWinMatch]]);
const cashBet = { ...bet, payment: 100000, units: 1000, unitPrice: 100, commission: 0 };
const commissionBet = { ...cashBet, payment: 98000, commission: 2 };
function checkSlip(item, paid, net, balance, fixtures = matchMap) {
  const result = settleSlip([item], fixtures, dates[0], paid * 100);
  assert.equal(result.winLoseCents, net * 100);
  assert.equal(result.balanceCents, balance * 100);
}
checkSlip(cashBet, 100000, -95000, -195000);
checkSlip(commissionBet, 0, -21000, -21000, new Map([[1, fixture]]));
checkSlip(commissionBet, 0, -96900, -96900);
checkSlip(commissionBet, 30000, -96900, -126900);
checkSlip(commissionBet, 100000, -96900, -196900);
checkSlip({ ...commissionBet, unitPrice: undefined }, 0, -96900, -96900);
checkSlip(commissionBet, 30000, 197000, 167000, new Map([[1, { ...fixture, homeGoals: 0, awayGoals: 0 }]]));
checkSlip({ ...commissionBet, hdp: "1(0)" }, 30000, 102000, 72000, new Map([[1, fixture]]));
assert.equal(settleSlip([commissionBet], matchMap, dates[0]).balanceCents, undefined);
assert.equal(settleSlip([commissionBet], new Map(), dates[0], 0), undefined);
assert.equal(settleSlip([{ ...commissionBet, winningFeePercent: undefined }], matchMap, dates[0], 0), undefined);
const goalCommissionBet = { ...commissionBet, id: "goal-commission", type: "Over", teamId: null, direction: "up", hdp: "1(0)", commission: 5, payment: 95000 };
assert.equal(settleSlip([commissionBet, goalCommissionBet], matchMap, dates[0], 0).winLoseCents, -19665000);
storage.clear();
localStorage.setItem("euro_mock_matches", JSON.stringify([fullWinMatch]));
store(dates[0], [commissionBet], 3000000);
const slipRows = reportRows(1, [dates[0]], names, "", 1, 100);
assert.equal(slipRows[0][4], "-96900.00");
assert.equal(slipRows[0][5], "30000.00");
assert.equal(slipRows[0][6], "-126900.00");
assert.equal(winLoseReportPrint({ ...winLoseSource, rows: slipRows }).tableFooter.totals[6], "-126,900");
store(dates[0], [commissionBet, { ...cashBet, id: "other-customer", accountId: "other" }], 3000000);
const filteredSlip = reportRows(1, [dates[0]], names, "a", 1, 100)[0];
assert.equal(filteredSlip[4], "-96900.00");
assert.equal(filteredSlip[5], "—");
assert.equal(filteredSlip[6], "—");
console.log("Slip win/loss, per-line commission, received cash, filters and footer integration passed.");

storage.clear();
localStorage.setItem("euro_mock_matches", JSON.stringify([
  { ...fixture, homeGoals: 2, awayGoals: undefined },
  { ...fixture, id: 2, homeGoals: undefined, awayGoals: undefined },
  { ...fixture, id: 3, scheduleDate: dates[1], homeGoals: undefined, awayGoals: undefined },
]));
store(dates[0], [commissionBet], 3000000);
assert.equal(reportRows(1, [dates[0]], names, "", 1, 100)[0][4], "—");
enableResultReports(dates[0]);
assert.equal(firstPendingSchedule([dates[0]]), undefined);
assert.equal(matchService.getAll()[0].homeGoals, 2);
assert.equal(matchService.getAll()[0].awayGoals, 0);
assert.equal(matchService.getAll()[1].homeGoals, 0);
assert.equal(matchService.getAll()[1].awayGoals, 0);
assert.equal(matchService.getAll()[2].homeGoals, undefined);
assert.equal(reportRows(1, [dates[0]], names, "", 1, 100)[0][4], "-96900.00");
assert.equal(reportRows(1, [dates[0]], names, "", 1, 100)[0][6], "-126900.00");
matchService.saveAll([{ ...fixture, homeGoals: -1 }]);
const beforeInvalidCalculation = JSON.stringify([...storage]);
assert.throws(() => enableResultReports(dates[0]));
assert.equal(JSON.stringify([...storage]), beforeInvalidCalculation);
matchService.saveAll([fullWinMatch]);
const { changeSlip } = load("src/services/slips.ts");
const legacySlip = { id: "legacy-fee", scheduleDate: dates[0], savedAt: dates[0], paidCents: 0,
  items: [{ ...cashBet, winningFeePercent: undefined }] };
const confirmedFee = changeSlip(legacySlip, { kind: "detail", itemId: cashBet.id,
  values: { team: "1", units: "1000", commission: "0", fee: "0", line: "1", adjustment: "20", odd: "1" } });
assert.equal(confirmedFee.items[0].winningFeePercent, 0);
assert.equal(settleSlip(confirmedFee.items, matchMap, dates[0], 0).winLoseCents, -10000000);
console.log("Calculate commits displayed zero goals, preserves other schedules and saves explicit legacy fees.");

const { formatReportCell, formatIntegerReportAmount } = load("src/utils/reportAmounts.ts");
for (const column of ["နိုင်/ရှုံး ပမာဏ", "ရ/ပေး"]) {
  assert.equal(formatReportCell(column, "-97000.00"), "-97,000");
  assert.equal(formatReportCell(column, "6680.25"), "6,680");
  assert.equal(formatReportCell(column, "6,680.75"), "6,681");
  assert.equal(formatReportCell(column, "-6,680.50"), "-6,681");
  assert.equal(formatReportCell(column, "—"), "—");
  assert.equal(formatReportCell(column, "-0.25"), "0");
}
assert.equal(formatReportCell("ပေးငွေ", "30000.25"), "30,000");
assert.equal(formatReportCell("နိုင်/ရှုံး ရာခိုင်နှုန်း", "-20%"), "-20%");
assert.equal(formatReportCell("အဆ", "1.00"), "1.00");
assert.equal(formatIntegerReportAmount(""), "");
assert.equal(formatIntegerReportAmount("4,680.25"), "4,680");
assert.equal(footerReport.tableFooter.totals[4], "6,680.25");
console.log("Integer report display, signed rounding, unchanged columns and precise source totals passed.");

const { addCustomerSlip, customerBalance } = load("src/services/customerSettlement.ts");
const customerGroups = new Map();
const lostBet = { ...commissionBet, id: "house-win", matchId: 2 };
const statementMatches = new Map([[1, fullWinMatch], [2, { ...fixture, id: 2, homeGoals: 0, awayGoals: 0 }]]);
addCustomerSlip(customerGroups, [commissionBet], statementMatches, dates[0], 3000000);
addCustomerSlip(customerGroups, [lostBet], statementMatches, dates[0], 0);
assert.equal(customerGroups.get("a").winCents, 19700000);
assert.equal(customerGroups.get("a").loseCents, -9690000);
assert.equal(customerGroups.get("a").paidCents, 3000000);
assert.equal(customerBalance(customerGroups.get("a")), 7010000);
// The user's example uses an already-net 45,000 loss plus 50,000 cash received.
assert.equal(customerBalance({ winCents: 0, loseCents: -4500000, paidCents: 5000000, known: true }), -9500000);
storage.clear();
const secondDateLoss = { ...fixture, id: 2, scheduleDate: dates[1], homeGoals: 0, awayGoals: 0 };
localStorage.setItem("euro_mock_matches", JSON.stringify([fullWinMatch, secondDateLoss]));
store(dates[0], [cashBet], 10000000);
let statement = reportRows(2, [dates[0]], names, "", 1, 100);
assert.deepEqual(Array.from(statement[0]), ["1", "A", "0.00", "-95000.00", "100000.00", "-195000.00"]);
store(dates[1], [{ ...cashBet, id: "second-date", matchId: 2 }], 0);
statement = reportRows(2, dates, names, "a", 1, 100);
assert.equal(statement.length, 1);
assert.equal(statement[0][2], "195000.00");
assert.equal(statement[0][3], "-95000.00");
assert.equal(statement[0][4], "100000.00");
assert.equal(statement[0][5], "0.00");
const { reportWithTotals } = load("src/services/winLoseReportPrint.ts");
const statementFooter = reportWithTotals({ title: "Customer", subtitle: "", columns: ["စဉ်", "ထိုးသား", "နိုင်", "ရှုံး", "ရပေး", "နိုင်/ရှုံး ပမာဏ"], rows: statement }, [4, 5]);
assert.equal(statementFooter.tableFooter.totals[4], "100,000");
assert.equal(statementFooter.tableFooter.totals[5], "0");
assert.equal(formatReportCell("ရှုံး", statement[0][3]), "-95,000");
assert.equal(formatReportCell("ရပေး", statement[0][4]), "100,000");
store(dates[0], [cashBet, { ...cashBet, id: "customer-b", accountId: "b" }], 10000000);
const mixedCustomers = reportRows(2, [dates[0]], names, "", 1, 100);
assert.equal(mixedCustomers.length, 2);
for (const row of mixedCustomers) {
  assert.equal(row[3], "-95000.00");
  assert.equal(row[4], "—");
  assert.equal(row[5], "—");
}
const filteredCustomer = reportRows(2, [dates[0]], names, "a", 1, 100)[0];
assert.equal(filteredCustomer[4], "—");
assert.equal(reportRows(2, [dates[0]], names, "a", 2, 100).length, 0);
assert.equal(reportRows(2, [dates[0]], names, "absent", 1, 100).length, 0);
console.log("Customer statement house wins/losses, cash, cross-schedule grouping, filters and footer passed.");

storage.clear();
const fiftyThousand = { ...cashBet, units: 500, payment: 50000, hdp: "0(-60)" };
const houseLossFixture = { ...fixture, homeGoals: 1, awayGoals: 0 };
const houseWinFixture = { ...fixture, homeGoals: 0, awayGoals: 1 };
for (const [item, fixtureForCase, percent, amount, net] of [
  [fiftyThousand, houseWinFixture, "100%", 97500, 50000],
  [fiftyThousand, houseLossFixture, "-100%", -47500, -47500],
  [{ ...fiftyThousand, hdp: "0(20)" }, { ...fixture, homeGoals: 0, awayGoals: 0 }, "-20%", -9500, -9500],
  [{ ...fiftyThousand, hdp: "0(0)" }, { ...fixture, homeGoals: 0, awayGoals: 0 }, "0%", 50000, 0],
  [{ ...fiftyThousand, commission: 2, payment: 49000 }, houseWinFixture, "100%", 98500, 49000],
]) {
  localStorage.setItem("euro_mock_matches", JSON.stringify([fixtureForCase]));
  store(dates[0], [item], 5000000);
  const detail = reportRows(0, [dates[0]], names, "", 1, 100)[0];
  const slip = reportRows(1, [dates[0]], names, "", 1, 100)[0];
  const customer = reportRows(2, [dates[0]], names, "", 1, 100)[0];
  assert.equal(detail[5], percent);
  assert.equal(detail[7], net.toFixed(2));
  assert.equal(slip[4], amount.toFixed(2));
  assert.equal(Number(customer[2]) + Number(customer[3]), amount);
  assert.equal(detailReportPrint(Array(11).fill("Column"), [detail], "").detailPrint.total,
    new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(net));
}
console.log("Detail net results and separate slip and customer totals passed.");

const { settleHouseLine } = load("src/services/slipSettlement.ts");
const { settleDetailLine } = load("src/services/slipSettlement.ts");
const sample = { ...fiftyThousand, commission: 2, winningFeePercent: 5, payment: 49000 };
for (const [percent, units, expected] of [
  [100, 500, 49000], [-100, 500, -48500], [-60, 500, -29100],
  [60, 3000, 176400], [-100, 3000, -291000], [0, 500, 0],
]) {
  const line = { ...sample, units, hdp: "1(" + -percent + ")" };
  assert.equal(settleDetailLine(line, fixture).winLoseCents, expected * 100);
}
assert.equal(settleDetailLine({ ...sample, winningFeePercent: undefined }, houseLossFixture).winLoseCents, undefined);
assert.equal(settleDetailLine({ ...sample, unitPrice: undefined }, houseWinFixture).winLoseCents, 4900000);

// Even a saved commission must not affect the $CASH detail result.
const cashSample = { ...sample, accountId: "$CASH", winningFeePercent: 3 };
assert.equal(settleDetailLine({ ...cashSample, unitPrice: undefined }, houseWinFixture).winLoseCents, 5000000);
storage.clear();
localStorage.setItem("euro_mock_matches", JSON.stringify([fixture]));
localStorage.setItem("euro_mock_discounts", JSON.stringify({
  "$CASH": { bodyCommission: "2", goalCommission: "2", discount: "5" },
}));
store(dates[0], ["1(-100)", "1(100)", "1(-60)", "1(60)"].map((hdp, i) =>
  ({ ...cashSample, id: String(i), hdp })), 0);
enableResultReports(dates[0]);
const cashRows = reportRows(0, [dates[0]], names, "$CASH", 1, 100);
assert.deepEqual(Array.from(cashRows, row => row[7]), ["50000.00", "-47500.00", "30000.00", "-28500.00"]);
assert.equal(detailReportPrint([], cashRows, "").detailPrint.total, "4,000");
storage.clear();
// A blank $CASH setting displays 5% but older sales captured zero.
localStorage.setItem("euro_mock_matches", JSON.stringify([fixture]));
const screenshotItems = [commissionBet, { ...cashBet, accountId: "$CASH", units: 500,
  payment: 50000, winningFeePercent: 0 }].flatMap(item =>
  ["1(20)", "1(-100)", "1(100)"].map(hdp => ({ ...item, id: item.accountId + hdp, hdp })));
store(dates[0], screenshotItems, 0);
enableResultReports(dates[0]);
const screenshotRows = reportRows(0, [dates[0]], names, "", 1, 100);
assert.deepEqual(Array.from(screenshotRows, row => row[7]),
  ["-19400.00", "98000.00", "-97000.00", "-9500.00", "50000.00", "-47500.00"]);
assert.equal(detailReportPrint([], screenshotRows, "").detailPrint.total, "-25,400");
const { discountService } = load("src/services/discountService.ts");
assert.equal(Number(discountService.get("$CASH").discount), 5);
const cashAmounts = () => Array.from(reportRows(0, [dates[0]], names, "$CASH", 1, 100), row => row[7]);
for (const [discount, expected] of [["7.5", ["-9250.00", "50000.00", "-46250.00"]],
  ["", ["-9500.00", "50000.00", "-47500.00"]]]) {
  const previous = cashAmounts();
  discountService.save("$CASH", { bodyCommission: "", goalCommission: "", discount });
  assert.equal(Number(discountService.get("$CASH").discount), Number(discount || "5"));
  assert.deepEqual(cashAmounts(), previous);
  for (let repeat = 0; repeat < 2; repeat++) {
    enableResultReports(dates[0]);
    assert.deepEqual(cashAmounts(), expected);
  }
}
localStorage.setItem("euro_mock_discounts", JSON.stringify({
  "$CASH": { bodyCommission: "", goalCommission: "", discount: "0.00" },
}));
enableResultReports(dates[0]);
assert.deepEqual(Array.from(reportRows(0, [dates[0]], names, "$CASH", 1, 100), row => row[7]),
  ["-10000.00", "50000.00", "-50000.00"]);
storage.clear();
const twoThousandUnits = { ...cashBet, units: 2000, unitPrice: 100, payment: 194000,
  hdp: "0(-60)", commission: 3, winningFeePercent: 5 };
assert.equal(settleHouseLine(twoThousandUnits, houseLossFixture).winLoseCents, -19570000);
assert.equal(settleHouseLine({ ...twoThousandUnits, winningFeePercent: 2 }, houseLossFixture).winLoseCents, -20188000);
localStorage.setItem("euro_mock_matches", JSON.stringify([houseLossFixture]));
store(dates[0], [twoThousandUnits], 0);
assert.equal(reportRows(0, [dates[0]], names, "", 1, 100)[0][7], "-196000.00");
assert.equal(reportRows("bettor", [dates[0]], names, "", 1, 100)[0][10], "-196000.00");
assert.equal(reportRows(1, [dates[0]], names, "", 1, 100)[0][4], "-195700.00");
assert.equal(reportRows(2, [dates[0]], names, "", 1, 100)[0][3], "-195700.00");
console.log("Full bettor win uses fee less commission in Report Details.");

storage.clear();
const oldFeeBet = { ...twoThousandUnits, winningFeePercent: 2 };
localStorage.setItem("euro_mock_matches", JSON.stringify([houseWinFixture]));
store(dates[0], [oldFeeBet], 0);
localStorage.setItem("euro_mock_discounts", JSON.stringify({ a: { bodyCommission: "9", goalCommission: "7", discount: "5" } }));
const originalSales = localStorage.getItem("euro_mock_saved_sales:" + dates[0]);
assert.equal(reportRows(0, [dates[0]], names, "", 1, 100)[0][7], "194000.00");
enableResultReports(dates[0]);
assert.equal(firstPendingSchedule([dates[0]]), undefined);
assert.equal(reportRows(0, [dates[0]], names, "", 1, 100)[0][7], "194000.00");
assert.equal(reportRows(1, [dates[0]], names, "", 1, 100)[0][4], "396000.00");
assert.equal(reportRows(2, [dates[0]], names, "", 1, 100)[0][2], "396000.00");
assert.equal(localStorage.getItem("euro_mock_saved_sales:" + dates[0]), originalSales);
localStorage.setItem("euro_mock_discounts", JSON.stringify({ a: { bodyCommission: "9", goalCommission: "7", discount: "6" } }));
assert.equal(reportRows(0, [dates[0]], names, "", 1, 100)[0][7], "194000.00");
const calculationBeforeFailure = localStorage.getItem("euro_result_reports:" + dates[0]);
const originalSetItem = localStorage.setItem;
localStorage.setItem = (key, value) => {
  if (key.startsWith("euro_result_reports:")) throw new Error("Storage full");
  originalSetItem(key, value);
};
assert.throws(() => enableResultReports(dates[0]));
assert.equal(localStorage.getItem("euro_result_reports:" + dates[0]), calculationBeforeFailure);
localStorage.setItem = originalSetItem;
enableResultReports(dates[0]);
assert.equal(reportRows(0, [dates[0]], names, "", 1, 100)[0][7], "194000.00");
// Legacy score-only snapshots still work and use the original captured fee.
localStorage.setItem("euro_result_reports:" + dates[0], JSON.stringify([[1, 1, 2, 0, 1]]));
assert.equal(firstPendingSchedule([dates[0]]), undefined);
assert.equal(reportRows(0, [dates[0]], names, "", 1, 100)[0][7], "194000.00");
localStorage.setItem("euro_mock_discounts", JSON.stringify({ a: { bodyCommission: "3", goalCommission: "3", discount: "" } }));
enableResultReports(dates[0]);
assert.equal(reportRows(0, [dates[0]], names, "", 1, 100)[0][7], "194000.00");
console.log("Recalculate refreshes current winning fees, preserves saved commission/history and retains legacy compatibility.");

// Confirmed example: 100 units at 1,000, house +10%, commission 2%, fee 5%.
storage.clear();
const actualBet = { ...cashBet, units: 100, unitPrice: 1000, payment: 98000, commission: 2, hdp: "1(-10)" };
localStorage.setItem("euro_mock_matches", JSON.stringify([fixture]));
store(dates[0], [actualBet], 3000000);
assert.equal(settleHouseLine(actualBet, fixture).winLoseCents, 11150000);
assert.equal(settleHouseLine({ ...actualBet, unitPrice: undefined }, fixture).winLoseCents, 11150000);
assert.equal(settleHouseLine({ ...actualBet, hdp: "1(10)", winningFeePercent: undefined }, fixture).winLoseCents, undefined);
assert.equal(settleHouseLine({ ...actualBet, winningFeePercent: undefined }, fixture).winLoseCents, undefined);
const actualDetail = reportRows(0, [dates[0]], names, "", 1, 100);
assert.equal(actualDetail[0][7], "9800.00");
assert.equal(detailReportPrint(Array(11).fill("Column"), actualDetail, "").detailPrint.total, "9,800");
const actualSlip = reportRows(1, [dates[0]], names, "", 1, 100);
assert.equal(actualSlip[0][4], "111500.00");
assert.equal(actualSlip[0][6], "81500.00");
const actualCustomer = reportRows(2, [dates[0]], names, "", 1, 100);
assert.equal(actualCustomer[0][2], "111500.00");
assert.equal(actualCustomer[0][5], "81500.00");
console.log("Confirmed 9,800 detail and 111,500 slip amounts, saved unit price, missing fees and all report totals passed.");

storage.clear();
const orderNames = new Map([["z", "Zaw"], ["a", "aung"], ["$CASH", "$CASH"]]);
for (const [i, date] of dates.entries()) {
  const accounts = i === 0 ? ["z", "$CASH", "a", "z"] : ["a", "$CASH"];
  localStorage.setItem("euro_mock_saved_sales:" + date, JSON.stringify(accounts.map((accountId, j) => ({
    id: date + j, scheduleDate: date, savedAt: date, slipNumber: i * 4 + j + 1,
    items: [{ ...cashBet, id: "line-" + date + j, accountId }],
  }))));
}
const ordered = reportRows(1, dates, orderNames, "", 1, 100);
assert.deepEqual(Array.from(ordered, row => [row[0], row[2], row[3]]), [
  ["1", "2", "$CASH"], ["2", "6", "$CASH"], ["3", "3", "aung"],
  ["4", "5", "aung"], ["5", "4", "Zaw"], ["6", "1", "Zaw"],
]);
assert.deepEqual(Array.from(reportRows(1, dates, orderNames, "", 3, 5), row => [row[0], row[2]]),
  [["1", "3"], ["2", "5"], ["3", "4"]]);
console.log("Win Lose account order, cash priority, slip IDs and filtered numbering passed.");
