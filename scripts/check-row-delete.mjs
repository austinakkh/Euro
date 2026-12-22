import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

// Isolate keyboard eligibility from browser focus quirks and live slip storage.
class TestElement {
  constructor(editable = false) { this.editable = editable; }
  closest() { return this.editable ? this : null; }
}
const module = { exports: {} };
const code = ts.transpileModule(fs.readFileSync("src/utils/rowDelete.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
vm.runInNewContext(code, { module, exports: module.exports, Element: TestElement });
const { shouldDeleteRow } = module.exports;
const event = { key: "Delete", repeat: false, nativeEvent: { isComposing: false }, ctrlKey: false, altKey: false, metaKey: false, target: new TestElement() };
assert.equal(shouldDeleteRow(event), true);
assert.equal(shouldDeleteRow({ ...event, target: new TestElement(true) }), false);
assert.equal(shouldDeleteRow({ ...event, key: "Backspace" }), false);
assert.equal(shouldDeleteRow({ ...event, repeat: true }), false);
assert.equal(shouldDeleteRow({ ...event, nativeEvent: { isComposing: true } }), false);
for (const key of ["ctrlKey", "altKey", "metaKey"]) assert.equal(shouldDeleteRow({ ...event, [key]: true }), false);
assert.equal(shouldDeleteRow({ ...event, target: {} }), false);
console.log("Row/child Delete, editable field protection, repeated keys, composition and modifier checks passed.");
