export interface VaultFileRecord { path: string; title: string; body: string; size: number }

const MAX_PATH_LENGTH = 512;
const MAX_SEGMENT_LENGTH = 120;
export const MAX_VAULT_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_VAULT_TOTAL_BYTES = 32 * 1024 * 1024;

/** Normalize a relative vault path and reject traversal or OS-absolute paths. */
export function normalizeVaultPath(input: string): string | null {
  if (typeof input !== "string" || input.length === 0 || input.length > MAX_PATH_LENGTH) return null;
  const path = input.replaceAll("\\", "/");
  if (path.startsWith("/") || /^[a-z]:/i.test(path) || path.includes("\0")) return null;
  const segments = path.split("/");
  if (segments.some((part) => !part || part === "." || part === ".." || part.length > MAX_SEGMENT_LENGTH || /[\u0000-\u001f]/.test(part))) return null;
  return segments.join("/");
}

export function isMarkdownVaultPath(input: string): boolean {
  const path = normalizeVaultPath(input);
  if (!path || !/\.md$/i.test(path)) return false;
  return !path.split("/").some((segment) => segment.startsWith("."));
}

export function createVaultRecord(pathInput: string, body: string): VaultFileRecord | null {
  const path = normalizeVaultPath(pathInput);
  if (!path || !isMarkdownVaultPath(path) || typeof body !== "string") return null;
  const size = new TextEncoder().encode(body).byteLength;
  if (size > MAX_VAULT_FILE_BYTES) return null;
  const fileName = path.split("/").at(-1) || "Untitled.md";
  return { path, title: fileName.replace(/\.md$/i, "") || "Untitled", body, size };
}

export function sortVaultRecords(records: VaultFileRecord[]): VaultFileRecord[] {
  return [...records].sort((a, b) => a.path.localeCompare(b.path, undefined, { sensitivity: "base" }));
}
