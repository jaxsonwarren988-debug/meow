"use client";

// Centralized validation for every external URL this OS opens on the user's behalf.
// Only standard web protocols are permitted; javascript:, data:, blob:, and file: schemes are rejected.

export type SafeUrl = { ok: true; href: string; hostname: string } | { ok: false; reason: string };

export function inspectExternalUrl(raw: string): SafeUrl {
  const value = raw.trim();
  if (!value) return { ok: false, reason: "Enter a website address." };
  if (/[\s"']/.test(value)) return { ok: false, reason: "The address contains characters that are not valid in a URL." };
  let url: URL;
  try {
    url = new URL(value.includes("://") ? value : `https://${value}`);
  } catch {
    return { ok: false, reason: "We could not parse that address." };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return { ok: false, reason: "Only https:// and http:// website addresses are supported." };
  }
  if (url.username || url.password) return { ok: false, reason: "Addresses with embedded credentials are not allowed." };
  return { ok: true, href: url.href, hostname: url.hostname.replace(/^www\./, "") };
}

/** Opens a validated external address in a normal browser tab. Returns an error string instead of throwing. */
export async function openExternalSafely(raw: string): Promise<string | null> {
  const result = inspectExternalUrl(raw);
  if (!result.ok) return result.reason;
  const win = window.open(result.href, "_blank", "noopener,noreferrer");
  if (!win) return "Pop-up blocked. Use the normal Open link instead.";
  return null;
}
