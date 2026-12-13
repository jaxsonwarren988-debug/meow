export interface TextDiffSummary { unified: string; added: number; removed: number }

/** Bounded, deterministic JavaScript fallback for the Rust/WASM line diff. */
export function diffTextFallback(left: string, right: string): TextDiffSummary {
  if (new TextEncoder().encode(left).length + new TextEncoder().encode(right).length > 500_000) {
    throw new Error("Compare up to 500 KB of text at a time.");
  }
  const splitLines = (text: string) => text.length === 0 ? [] : text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n$/, "").split("\n");
  const a = splitLines(left), b = splitLines(right);
  if (a.length * b.length > 1_500_000) throw new Error("Fallback comparison limit reached. Build the Rust/WASM module for larger files.");
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * width + j] = a[i] === b[j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }
  const lines = ["--- original", "+++ updated"];
  let i = 0, j = 0, added = 0, removed = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { lines.push(` ${a[i++]}`); j++; }
    else if (table[i * width + j + 1] >= table[(i + 1) * width + j]) { lines.push(`+${b[j++]}`); added++; }
    else { lines.push(`-${a[i++]}`); removed++; }
  }
  while (i < a.length) { lines.push(`-${a[i++]}`); removed++; }
  while (j < b.length) { lines.push(`+${b[j++]}`); added++; }
  return { unified: lines.join("\n"), added, removed };
}
