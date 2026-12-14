import { diffTextFallback, MAX_INPUT_BYTES } from "./text-diff.js";

const MAX_OUTPUT_BYTES = 2_000_000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function countDiff(output) {
  let added = 0;
  let removed = 0;
  for (const line of output.split("\n")) {
    if (line.startsWith("+") && !line.startsWith("+++")) added++;
    else if (line.startsWith("-") && !line.startsWith("---")) removed++;
  }
  return { added, removed };
}

function assertWasmExports(exports) {
  if (!(exports.memory instanceof WebAssembly.Memory)
    || typeof exports.omen_alloc !== "function"
    || typeof exports.omen_free !== "function"
    || typeof exports.omen_diff !== "function") {
    throw new Error("Rust WASM module has an unexpected export layout.");
  }
}

function executeWasmDiff(exports, left, right) {
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  const leftPointer = exports.omen_alloc(leftBytes.length);
  const rightPointer = exports.omen_alloc(rightBytes.length);
  let outputPointer = 0;
  let outputLength = 0;

  try {
    new Uint8Array(exports.memory.buffer, leftPointer, leftBytes.length).set(leftBytes);
    new Uint8Array(exports.memory.buffer, rightPointer, rightBytes.length).set(rightBytes);
    const packed = exports.omen_diff(leftPointer, leftBytes.length, rightPointer, rightBytes.length);
    if (typeof packed !== "bigint") throw new Error("Rust WASM returned an invalid pointer/length value.");

    outputPointer = Number(packed >> 32n);
    outputLength = Number(packed & 0xffff_ffffn);
    if (!Number.isSafeInteger(outputPointer) || outputPointer <= 0
      || !Number.isSafeInteger(outputLength) || outputLength > MAX_OUTPUT_BYTES
      || outputPointer + outputLength > exports.memory.buffer.byteLength) {
      throw new Error("Rust diff result exceeded the supported memory range.");
    }

    let output;
    try {
      output = decoder.decode(new Uint8Array(exports.memory.buffer, outputPointer, outputLength));
    } finally {
      exports.omen_free(outputPointer, outputLength);
      outputPointer = 0;
    }
    if (output.startsWith("!omen-error:")) throw new Error(output.slice("!omen-error:".length).trim());
    return { ok: true, mode: "rust-wasm", output, ...countDiff(output) };
  } finally {
    if (outputPointer) exports.omen_free(outputPointer, outputLength);
    if (leftPointer) exports.omen_free(leftPointer, leftBytes.length);
    if (rightPointer) exports.omen_free(rightPointer, rightBytes.length);
  }
}

export function createDiffRunner({ fetcher = globalThis.fetch, instantiate = WebAssembly.instantiate } = {}) {
  let wasmExportsPromise;
  const loadWasm = () => {
    if (!wasmExportsPromise) {
      wasmExportsPromise = (async () => {
        const response = await fetcher("/wasm/text_diff.wasm", { cache: "force-cache" });
        if (!response.ok) throw new Error(`Rust WASM module unavailable (HTTP ${response.status}).`);
        const { instance } = await instantiate(await response.arrayBuffer(), {});
        assertWasmExports(instance.exports);
        return instance.exports;
      })();
      wasmExportsPromise.catch(() => { wasmExportsPromise = undefined; });
    }
    return wasmExportsPromise;
  };

  return async function runDiffRequest(data) {
    const left = typeof data?.left === "string" ? data.left : "";
    const right = typeof data?.right === "string" ? data.right : "";
    if (encoder.encode(left).length + encoder.encode(right).length > MAX_INPUT_BYTES) {
      return { ok: false, mode: "javascript-fallback", error: "Compare up to 500 KB of text at a time." };
    }

    let fallbackReason = "";
    try {
      return executeWasmDiff(await loadWasm(), left, right);
    } catch (error) {
      fallbackReason = error instanceof Error ? error.message : "Rust/WASM is unavailable.";
    }

    try {
      return {
        ok: true,
        mode: "javascript-fallback",
        ...diffTextFallback(left, right),
        fallbackReason,
      };
    } catch (error) {
      return {
        ok: false,
        mode: "javascript-fallback",
        error: error instanceof Error ? error.message : "Could not compare these texts.",
        fallbackReason,
      };
    }
  };
}
