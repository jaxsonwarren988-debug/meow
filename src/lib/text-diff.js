const MAX_INPUT_BYTES = 500_000;
const MAX_LCS_CELLS = 1_500_000;
const encoder = new TextEncoder();

export function splitDiffLines(text) {
  if (text.length === 0) return [];
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n$/, "").split("\n");
}

export function diffTextFallback(left, right) {
  if (typeof left !== "string" || typeof right !== "string") {
    throw new TypeError("Both sides of the comparison must be text.");
  }
  if (encoder.encode(left).length + encoder.encode(right).length > MAX_INPUT_BYTES) {
    throw new Error("Compare up to 500 KB of text at a time.");
  }

  const a = splitDiffLines(left);
  const b = splitDiffLines(right);
  if (a.length * b.length > MAX_LCS_CELLS) {
    throw new Error("Fallback comparison limit reached. Build the Rust/WASM module for larger files.");
  }

  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const at = i * width + j;
      table[at] = a[i] === b[j]
        ? table[(i + 1) * width + j + 1] + 1
        : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }

  const lines = ["--- original", "+++ updated"];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      lines.push(` ${a[i++]}`);
      j++;
    } else if (table[i * width + j + 1] >= table[(i + 1) * width + j]) {
      lines.push(`+${b[j++]}`);
      added++;
    } else {
      lines.push(`-${a[i++]}`);
      removed++;
    }
  }
  while (i < a.length) { lines.push(`-${a[i++]}`); removed++; }
  while (j < b.length) { lines.push(`+${b[j++]}`); added++; }

  return { unified: lines.join("\n"), added, removed };
}

export { MAX_INPUT_BYTES, MAX_LCS_CELLS };
