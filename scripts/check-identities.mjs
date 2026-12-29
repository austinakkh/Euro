import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { webcrypto } from "node:crypto";
import ts from "typescript";

const storage = new Map();
let activeSession = new Map();
const localStorage = {
  get length() { return storage.size; }, key: index => [...storage.keys()][index] ?? null,
  getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
};
const sessionStorage = { getItem: key => activeSession.get(key) ?? null,
  setItem: (key, value) => activeSession.set(key, String(value)), removeItem: key => activeSession.delete(key) };
const cache = new Map();
function load(file) {
  const absolute = path.resolve(file);
  if (cache.has(absolute)) return cache.get(absolute).exports;
  const module = { exports: {} }; cache.set(absolute, module);
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(absolute, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { module, exports: module.exports, localStorage, sessionStorage, crypto: webcrypto, TextEncoder,
    require: name => load(path.resolve(path.dirname(absolute), `${name}.ts`)) }, { filename: absolute });
  return module.exports;
}
const { identityService: identity, identityStorageKey } = load("src/services/identityService.ts");
const { salesService } = load("src/services/salesService.ts");
const { reportRows } = load("src/services/reportRows.ts");
const { dailySales } = load("src/services/dailySales.ts");
assert.equal(Object.keys(identity.getActor()).length, 0);
await assert.rejects(() => identity.bootstrap("", "1", "A"));
await assert.rejects(() => identity.bootstrap("1", "", "A"));
assert.equal(storage.size, 0);
const first = await identity.bootstrap("1", "1", "A");
const user1 = identity.operators()[0];
const user2 = await identity.saveOperator("2", "2");
const user3 = await identity.saveOperator("3", "3");
const machineA = identity.machines()[0];
const machineB = identity.saveMachine("B");
const machineC = identity.saveMachine("C");
assert.equal(first.operatorName, "1");
assert.ok(Number.isFinite(first.startedAt));
assert.equal(identity.getSession().startedAt, first.startedAt);
assert.equal("startedAt" in identity.getActor(), false);
const [sessionKey, rawSession] = [...activeSession][0];
const legacySession = JSON.parse(rawSession);
delete legacySession.startedAt;
sessionStorage.setItem(sessionKey, JSON.stringify(legacySession));
assert.equal(identity.getSession().startedAt, undefined);
sessionStorage.setItem(sessionKey, rawSession);
assert.equal(identity.operators().length, 3);
assert.equal(Object.keys(user1).sort().join(","), "active,id,name");
const persisted = JSON.parse(storage.get(identityStorageKey));
assert.equal(persisted.operators[0].password, undefined);
assert.notEqual(persisted.operators[0].passwordHash, "1");
assert.equal(persisted.operators[0].passwordHash.length, 64);
assert.equal(persisted.operators[0].salt.length, 32);
assert.equal(JSON.parse([...activeSession.values()][0]).password, undefined);
await assert.rejects(() => identity.bootstrap("other", "p", "Other"));
await assert.rejects(() => identity.saveOperator(" 1 ", "x"));
assert.throws(() => identity.saveMachine("a"));
assert.throws(() => identity.saveMachine(" "));

const date = "2026-12-23";
localStorage.setItem("euro_mock_matches", JSON.stringify([{ id: 1, scheduleDate: date, matchDate: date, time: "12:00:00",
  homeTeamId: 1, awayTeamId: 2, homeGoals: 2, awayGoals: 0, hdp: "1(0)", overUnder: "1(0)" }]));
const item = { id: "", accountId: "$CASH", matchId: 1, matchName: "A -vs- B", teamName: "A", type: "Body",
  direction: "up", teamId: 1, units: 100, unitPrice: 100, payment: 10000, hdp: "1(0)", score: "—", odd: 1, commission: 0, winningFeePercent: 5 };
const sessions = new Map();
for (const machine of [machineA, machineB, machineC]) {
  for (const user of [user1, user2, user3]) {
    activeSession = new Map();
    await identity.login(user.name, user.name, machine.id);
    sessions.set(`${user.id}/${machine.id}`, activeSession);
    salesService.save(date, [{ ...item, id: webcrypto.randomUUID() }], "10000");
    const saved = salesService.getBySchedule(date).at(-1);
    assert.equal(saved.operatorId, user.id); assert.equal(saved.operatorName, user.name);
    assert.equal(saved.machineId, machine.id); assert.equal(saved.machineName, machine.name);
    assert.equal(saved.items[0].accountId, "$CASH");
  }
}
assert.equal(salesService.getBySchedule(date).length, 9);
const names = new Map([["$CASH", "$CASH"]]);
assert.equal(reportRows(0, [date], names, "", 1, 100, { operatorId: user1.id }).length, 3);
assert.equal(reportRows(1, [date], names, "", 1, 100, { machineId: machineB.id }).length, 3);
assert.equal(reportRows(1, [date], names, "", 1, 100, { machineId: machineB.id })[0][7], "B");
assert.equal(reportRows(0, [date], names, "", 1, 100, { operatorId: user2.id, machineId: machineB.id }).length, 1);
assert.equal(reportRows(2, [date], names, "", 1, 100, { operatorId: user2.id })[0][3], "-28500.00");
assert.equal(dailySales([date], names, "", { operatorId: user2.id }).summary.paid, "30,000");
assert.equal(reportRows(0, [date], names, "", 1, 100, { operatorId: "missing" }).length, 0);

activeSession = sessions.get(`${user2.id}/${machineC.id}`);
const original = salesService.getBySchedule(date)[0];
const { salesChangeRows, saleDetailValues } = load("src/services/salesChange.ts");
const filter = { matchId: 1, goals: false, account: "$CASH", allTimes: false, from: "23:00", to: "01:00" };
const sample = [{ ...original, savedAt: date + "T00:30:00" }];
assert.equal(salesChangeRows(sample, filter).length, 1);
for (const patch of [{ goals: true }, { account: "other" }, { matchId: 2 }, { from: "01:00", to: "23:00" }]) {
  assert.equal(salesChangeRows(sample, { ...filter, ...patch }).length, 0);
}
const expected = original.items[0];
const change = { kind: "detail", itemId: expected.id, values: { ...saleDetailValues(expected), units: "200" } };
salesService.revise(date, original.id, change, expected);
assert.throws(() => salesService.revise(date, original.id, change, expected));
assert.equal(salesService.getBySchedule(date)[0].items[0].units, 200);
const revision = salesService.getHistory()[0];
assert.equal(revision.operatorId, user2.id); assert.equal(revision.machineId, machineC.id);
assert.equal(revision.before.operatorId, user1.id); assert.equal(revision.after.operatorId, user1.id);
assert.equal(revision.after.machineId, machineA.id);
assert.throws(() => identity.remove("operators", user2.id));
assert.throws(() => identity.remove("machines", machineC.id));
identity.remove("operators", user3.id);
identity.remove("machines", machineA.id);
assert.equal(identity.operators().length, 2);
assert.equal(identity.operators(true).find(user => user.id === user3.id).active, false);
assert.equal(identity.machines(true).find(machine => machine.id === machineA.id).active, false);
assert.equal(reportRows(0, [date], names, "", 1, 100, { machineId: machineA.id }).length, 3);
await assert.rejects(() => identity.login("3", "3", machineC.id));
await assert.rejects(() => identity.login("1", "1", machineA.id));
await assert.rejects(() => identity.login("1", "wrong", machineB.id));
await identity.saveOperator("One", "", user1.id);
identity.saveMachine("Renamed B", machineB.id);
await assert.rejects(() => identity.saveOperator("one", "x"));
assert.equal(salesService.getBySchedule(date)[0].operatorName, "1");
assert.equal(salesService.getBySchedule(date)[3].machineName, "B");
activeSession = new Map();
await identity.login("One", "1", machineB.id);
assert.equal(identity.getSession().machineName, "Renamed B");
await identity.saveOperator("2", "x", user2.id);
activeSession = sessions.get(`${user2.id}/${machineC.id}`);
assert.equal(identity.getSession(), null);
assert.throws(() => identity.getActor());
await assert.rejects(() => identity.login("2", "2", machineC.id));
await identity.login("2", "x", machineC.id);
const { matchService } = load("src/services/matchService.ts");
const [fixture] = JSON.parse(localStorage.getItem("euro_mock_matches"));
localStorage.setItem("euro_mock_matches", JSON.stringify([fixture, { ...fixture, id: 2 }]));
const lateSales = () => salesService.getHistory().filter(row => row.change.kind === "lateSale");
assert.equal(lateSales().length, 0);
matchService.setEnded(1, true);
const mixed = [{ ...item, id: "late" }, { ...item, id: "open", matchId: 2 }];
salesService.save(date, mixed, "20000");
salesService.save(date, mixed, "20000");
matchService.setEnded(1, false);
const slip = salesService.getBySchedule(date).at(-1);
assert.equal(slip.items.length, 2);
salesService.revise(date, slip.id, { kind: "deleteSlip" });
assert.equal(lateSales().length, 1);
assert.equal(lateSales()[0].before.items.length, 1);
assert.equal(lateSales()[0].before.items[0].id, "late");
assert.equal(lateSales()[0].operatorId, slip.operatorId);
identity.logout();
const beforeRejectedSave = JSON.stringify([...storage]);
assert.throws(() => salesService.save(date, [{ ...item, id: "logged-out" }], "0"));
assert.throws(() => salesService.revise(date, original.id, { kind: "deleteSlip" }));
assert.equal(JSON.stringify([...storage]), beforeRejectedSave);
console.log("One-character credentials, user/machine CRUD, nine login combinations, attribution, filters, revision actors and session invalidation passed.");
