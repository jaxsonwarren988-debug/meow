export type DigestAlgorithm = "SHA-256" | "SHA-384" | "SHA-512";

export async function digestText(text: string, algorithm: DigestAlgorithm = "SHA-256"): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) throw new Error("Web Crypto is unavailable. Use a secure context such as HTTPS or localhost.");
  if (new TextEncoder().encode(text).byteLength > 8 * 1024 * 1024) throw new Error("Text input is limited to 8 MB.");
  const bytes = await crypto.subtle.digest(algorithm, new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function decodeBase64Utf8(text: string): string {
  const normalized = text.replace(/\s/g, "");
  if (normalized.length > 11_000_000 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(normalized)) throw new Error("Enter valid standard Base64 text.");
  const binary = atob(normalized);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}
