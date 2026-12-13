import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

// Exercise the shipped TypeScript parser directly without adding a runtime
// dependency or evaluating user-controlled input. vm runs only transpiled,
// repository-owned module source; expressions are always parsed by the AST-free
// recursive-descent implementation in safe-math.ts.
const source = fs.readFileSync(new URL("../src/lib/safe-math.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const sandbox = { exports: {} };
vm.runInNewContext(js, sandbox, { timeout: 1000 });
const { evaluateExpression } = sandbox.exports;

const value = (expression) => {
  const result = evaluateExpression(expression);
  assert.equal(result.ok, true, `${expression}: ${result.error}`);
  return result.value;
};

test("safe math supports precedence, parentheses, unary and right-associative powers", () => {
  assert.equal(value("2 + 3 * 4"), 14);
  assert.equal(value("(2 + 3) * 4"), 20);
  assert.equal(value("-3 + +5"), 2);
  assert.equal(value("2^3^2"), 512);
  assert.equal(value("8 ÷ 2 × 3"), 12);
  assert.equal(value("7 % 4"), 3);
});

test("safe math rejects code, identifiers, property access and malformed input", () => {
  for (const expression of [
    "globalThis.process.exit()",
    "constructor.constructor('return 1')()",
    "1; alert(1)",
    "Math.random()",
    "2 ** 3",
    "(1 + 2",
    "",
  ]) {
    assert.equal(evaluateExpression(expression).ok, false, expression);
  }
});

test("safe math rejects division by zero, huge results, deep nesting and long inputs", () => {
  assert.equal(evaluateExpression("1 / 0").ok, false);
  assert.equal(evaluateExpression("10^10000").ok, false);
  assert.equal(evaluateExpression("(".repeat(40) + "1" + ")".repeat(40)).ok, false);
  assert.equal(evaluateExpression("1".repeat(201)).ok, false);
});
