import test from "node:test";
import assert from "node:assert/strict";
import { diffTextFallback, MAX_INPUT_BYTES, MAX_LCS_CELLS } from "../src/lib/text-diff.js";
import { createDiffRunner } from "../src/lib/text-diff-engine.js";

test("fallback diff handles identical and empty documents", () => {
  assert.deepEqual(diffTextFallback("", ""), { unified: "--- original\n+++ updated", added: 0, removed: 0 });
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
  assert.equal(MAX_INPUT_BYTES, 500_000);
  assert.equal(MAX_LCS_CELLS, 1_500_000);
});

test("runner uses the bounded JS fallback and keeps the WASM failure explanation", async () => {
  let fetchCount = 0;
  const run = createDiffRunner({ fetcher: async () => { fetchCount++; return { ok: false, status: 404 }; } });
  const result = await run({ left: "a\nb", right: "a\nc" });
  assert.equal(result.ok, true);
  assert.equal(result.mode, "javascript-fallback");
  assert.equal(result.added, 1);
  assert.equal(result.removed, 1);
  assert.match(result.fallbackReason, /HTTP 404/);
  assert.equal(fetchCount, 1);
});

test("runner does not refetch or reinstantiate a working WASM module per diff", async () => {
  let fetchCount = 0;
  let instantiateCount = 0;
  const exports = {
    memory: new WebAssembly.Memory({ initial: 1 }),
    omen_alloc: () => 8,
    omen_free: () => {},
    omen_diff: () => 64n << 32n,
  };
  const run = createDiffRunner({
    fetcher: async (_url, options) => {
      fetchCount++;
      assert.equal(options.cache, "force-cache");
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
    },
    instantiate: async () => { instantiateCount++; return { instance: { exports } }; },
  });
  const [first, second] = await Promise.all([
    run({ left: "one", right: "two" }),
    run({ left: "three", right: "four" }),
  ]);
  assert.equal(first.mode, "rust-wasm");
  assert.equal(second.mode, "rust-wasm");
  assert.equal(fetchCount, 1);
  assert.equal(instantiateCount, 1);
});

test("runner retries a failed WASM load on a later comparison", async () => {
  let fetchCount = 0;
  const run = createDiffRunner({ fetcher: async () => {
    fetchCount++;
    return fetchCount === 1 ? { ok: false, status: 503 } : { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
  }, instantiate: async () => ({ instance: { exports: {
    memory: new WebAssembly.Memory({ initial: 1 }),
    omen_alloc: () => 8, omen_free: () => {}, omen_diff: () => 64n << 32n,
  } } }) });
  assert.equal((await run({ left: "a", right: "b" })).mode, "javascript-fallback");
  assert.equal((await run({ left: "a", right: "b" })).mode, "rust-wasm");
  assert.equal(fetchCount, 2);
});

test("runner rejects oversized inputs before attempting WASM", async () => {
  let fetchCount = 0;
  const run = createDiffRunner({ fetcher: async () => { fetchCount++; throw new Error("should not fetch"); } });
  const result = await run({ left: "x".repeat(250_001), right: "y".repeat(250_001) });
  assert.equal(result.ok, false);
  assert.match(result.error, /500 KB/);
  assert.equal(fetchCount, 0);
});
