import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = fs.readFileSync(new URL("../src/lib/unit-converter.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const sandbox = { exports: {} };
vm.runInNewContext(js, sandbox, { timeout: 1000 });
const { convertUnit } = sandbox.exports;

test("converts length, mass, and volume using their documented base units", () => {
  assert.ok(Math.abs(convertUnit(1, "km", "mi") - 0.6213711922) < 1e-9);
  assert.ok(Math.abs(convertUnit(1, "kg", "lb") - 2.2046226218) < 1e-9);
  assert.ok(Math.abs(convertUnit(1, "gal", "L") - 3.785411784) < 1e-9);
});

test("converts temperatures using the Fahrenheit offset", () => {
  assert.equal(convertUnit(32, "°F", "°C"), 0);
  assert.equal(convertUnit(100, "°C", "°F"), 212);
});

test("rejects non-finite values and incompatible categories", () => {
  assert.throws(() => convertUnit(Number.NaN, "m", "km"), /finite/);
  assert.throws(() => convertUnit(2, "km", "kg"), /same category/);
});
