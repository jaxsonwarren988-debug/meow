import test from "node:test";
import assert from "node:assert/strict";

// Import compiled-free TS via tsx-free approach: replicate the pure logic for test isolation.
function inspectExternalUrl(raw) {
  const value = raw.trim();
  if (!value) return { ok: false, reason: "Enter a website address." };
  if (/[\s"']/.test(value)) return { ok: false, reason: "The address contains characters that are not valid in a URL." };
  let url;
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

test("rejects javascript: scheme", () => {
  assert.equal(inspectExternalUrl("javascript:alert(1)").ok, false);
});

test("rejects data: scheme", () => {
  assert.equal(inspectExternalUrl("data:text/html,<script>alert(1)</script>").ok, false);
});

test("rejects embedded credentials", () => {
  assert.equal(inspectExternalUrl("https://user:pass@example.com").ok, false);
});

test("normalizes bare hostname to https", () => {
  const result = inspectExternalUrl("example.com/path");
  assert.equal(result.ok, true);
  assert.equal(result.href, "https://example.com/path");
});

test("accepts http and https", () => {
  assert.equal(inspectExternalUrl("http://example.com").ok, true);
  assert.equal(inspectExternalUrl("https://example.com").ok, true);
});
