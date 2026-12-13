import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = fs.readFileSync(new URL("../src/lib/text-diff.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const sandbox = { exports: {}, TextEncoder, Uint32Array };
vm.runInNewContext(js, sandbox, { timeout: 1000 });
const { diffTextFallback } = sandbox.exports;

test("fallback diff handles identical and empty documents", () => {
  assert.deepEqual({ ...diffTextFallback("", "") }, { unified: "--- original\n+++ updated", added: 0, removed: 0 });
  assert.equal(diffTextFallback("alpha", "alpha").added, 0);
  assert.equal(diffTextFallback("alpha", "alpha").removed, 0);
});

test("fallback diff reports insertion and deletion counts", () => {
  const result = diffTextFallback("first\nlast", "first\nnew\nlast");
  assert.equal(result.added, 1);
  assert.equal(result.removed, 0);
  assert.match(result.unified, / first\n\+new\n last/);
  const removed = diffTextFallback("first\nold\nlast", "first\nlast");
  assert.equal(removed.added, 0);
  assert.equal(removed.removed, 1);
});

test("fallback diff preserves Unicode and bounds pathological documents", () => {
  const result = diffTextFallback("café\n🌙", "café\n☀️");
  assert.match(result.unified, / café/);
  assert.match(result.unified, /-🌙/);
  assert.match(result.unified, /\+☀️/);
  assert.throws(() => diffTextFallback("x\n".repeat(1300), "y\n".repeat(1300)), /Fallback comparison limit/);
  assert.throws(() => diffTextFallback("x".repeat(250_001), "y".repeat(250_001)), /500 KB/);
});
