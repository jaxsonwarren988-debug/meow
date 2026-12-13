/// <reference lib="webworker" />
import { diffTextFallback } from "@/lib/text-diff";

interface DiffRequest { left: string; right: string }
interface DiffResult { ok: boolean; mode: "rust-wasm" | "javascript-fallback"; output?: string; added?: number; removed?: number; error?: string }

type WasmExports = WebAssembly.Exports & {
  memory: WebAssembly.Memory;
  omen_alloc: (length: number) => number;
  omen_free: (pointer: number, length: number) => void;
  omen_diff: (leftPointer: number, leftLength: number, rightPointer: number, rightLength: number) => bigint;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function rustDiff(left: string, right: string): Promise<string> {
  const response = await fetch("/wasm/text_diff.wasm", { cache: "force-cache" });
  if (!response.ok) throw new Error(`Rust WASM module unavailable (HTTP ${response.status}).`);
  const bytes = await response.arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const wasm = instance.exports as WasmExports;
  if (!(wasm.memory instanceof WebAssembly.Memory) || typeof wasm.omen_alloc !== "function" || typeof wasm.omen_free !== "function" || typeof wasm.omen_diff !== "function") {
    throw new Error("Rust WASM module has an unexpected export layout.");
  }
  const a = encoder.encode(left), b = encoder.encode(right);
  const ap = wasm.omen_alloc(a.length), bp = wasm.omen_alloc(b.length);
  try {
    new Uint8Array(wasm.memory.buffer, ap, a.length).set(a);
    new Uint8Array(wasm.memory.buffer, bp, b.length).set(b);
    const packed = wasm.omen_diff(ap, a.length, bp, b.length);
    const ptr = Number(packed >> BigInt(32)), len = Number(packed & BigInt(0xffffffff));
    if (!Number.isSafeInteger(ptr) || !Number.isSafeInteger(len) || len > 2_000_000) throw new Error("Rust diff result exceeded the supported size.");
    const output = decoder.decode(new Uint8Array(wasm.memory.buffer, ptr, len));
    wasm.omen_free(ptr, len);
    return output;
  } finally {
    wasm.omen_free(ap, a.length);
    wasm.omen_free(bp, b.length);
  }
}

function count(output: string) {
  const lines = output.split("\n");
  return { added: lines.filter((line) => line.startsWith("+") && !line.startsWith("+++")).length, removed: lines.filter((line) => line.startsWith("-") && !line.startsWith("---")).length };
}

self.onmessage = async (event: MessageEvent<DiffRequest>) => {
  const left = typeof event.data?.left === "string" ? event.data.left : "";
  const right = typeof event.data?.right === "string" ? event.data.right : "";
  if (encoder.encode(left).length + encoder.encode(right).length > 500_000) {
    self.postMessage({ ok: false, mode: "javascript-fallback", error: "Compare up to 500 KB of text at a time." } satisfies DiffResult);
    return;
  }
  try {
    let output: string, mode: DiffResult["mode"];
    try {
      output = await rustDiff(left, right);
      if (output.startsWith("!omen-error:")) throw new Error(output.slice("!omen-error:".length).trim());
      mode = "rust-wasm";
      self.postMessage({ ok: true, mode, output, ...count(output) } satisfies DiffResult);
    } catch (rustError) {
      const fallback = diffTextFallback(left, right);
      self.postMessage({ ok: true, mode: "javascript-fallback", output: fallback.unified, added: fallback.added, removed: fallback.removed, error: rustError instanceof Error ? rustError.message : undefined } satisfies DiffResult);
    }
  } catch (error) {
    self.postMessage({ ok: false, mode: "javascript-fallback", error: error instanceof Error ? error.message : "Could not compare these texts." } satisfies DiffResult);
  }
};
