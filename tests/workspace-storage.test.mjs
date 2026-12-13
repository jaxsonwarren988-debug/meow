import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = fs.readFileSync(new URL("../src/lib/workspace-storage.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const sandbox = { exports: {} };
vm.runInNewContext(js, sandbox, { timeout: 1000 });
const { isValidWorkspaceData } = sandbox.exports;

test("validates versioned note and task records before app hydration", () => {
  assert.equal(isValidWorkspaceData("notes", [{ id: "n1", title: "Title", body: "Body", tags: ["work"], updatedAt: 123 }]), true);
  assert.equal(isValidWorkspaceData("tasks", [{ id: "t1", title: "Task", priority: "high", due: "2026-12-13", done: false, createdAt: 123 }]), true);
  assert.equal(isValidWorkspaceData("notes", [{ id: "n1", title: 2, body: "bad", tags: [], updatedAt: 1 }]), false);
  assert.equal(isValidWorkspaceData("tasks", [{ id: "t1", title: "x", priority: "urgent", due: "", done: false, createdAt: 1 }]), false);
});

test("enforces record count and size limits", () => {
  assert.equal(isValidWorkspaceData("notes", Array(5001).fill({})), false);
  assert.equal(isValidWorkspaceData("json-studio", "x".repeat(1_000_001)), false);
  assert.equal(isValidWorkspaceData("markdown", "# local"), true);
});
