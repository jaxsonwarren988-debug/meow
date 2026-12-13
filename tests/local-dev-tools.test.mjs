import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function loadModule(path) {
  const source = fs.readFileSync(new URL(path, import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const sandbox = { exports: {}, TextEncoder, TextDecoder, URL, BigInt, btoa: (value) => Buffer.from(value, "binary").toString("base64"), atob: (value) => Buffer.from(value, "base64").toString("binary") };
  vm.runInNewContext(js, sandbox, { timeout: 1000 });
  return sandbox.exports;
}
const net = loadModule("../src/lib/network-utils.ts");
const vault = loadModule("../src/lib/obsidian-vault-core.ts");
const markdown = loadModule("../src/lib/markdown-safe.ts");
const github = loadModule("../src/lib/github-catalog.ts");
const hashes = loadModule("../src/lib/browser-hash.ts");

test("IPv4 CIDR calculator handles common subnet and edge prefixes", () => {
  const lan = net.calculateIpv4Cidr("192.168.1.42/24");
  assert.equal(lan.network, "192.168.1.0");
  assert.equal(lan.broadcast, "192.168.1.255");
  assert.equal(lan.firstHost, "192.168.1.1");
  assert.equal(lan.lastHost, "192.168.1.254");
  assert.equal(lan.usableHostCount, 254n);
  const pointToPoint = net.calculateIpv4Cidr("10.0.0.1/31");
  assert.equal(pointToPoint.usableHostCount, 2n);
  assert.equal(pointToPoint.lastHost, "10.0.0.1");
  assert.equal(net.calculateIpv4Cidr("203.0.113.9/32").usableHostCount, 1n);
  assert.throws(() => net.calculateIpv4Cidr("192.168.1.2/33"), /between 0 and 32/);
  assert.throws(() => net.calculateIpv4Cidr("192.168.1.999/24"), /valid IPv4/);
  assert.throws(() => net.calculateIpv4Cidr("01.2.3.4/24"), /valid IPv4/);
});

test("pasted response headers are parsed safely and bounded", () => {
  const result = net.parsePastedResponseHeaders("HTTP/2 200 OK\r\ncontent-type: application/json\r\nSet-Cookie: a=b\r\n\r\n");
  assert.equal(result.statusLine, "HTTP/2 200 OK");
  assert.deepEqual(Array.from(result.headers, (header) => header.name), ["content-type", "Set-Cookie"]);
  assert.equal(net.parsePastedResponseHeaders("X Header: bad\nGood: okay").headers.length, 1);
  assert.throws(() => net.parsePastedResponseHeaders("x".repeat(32_001)), /32 KB/);
});

test("vault paths reject traversal, hidden paths, and non-Markdown files", () => {
  assert.equal(vault.normalizeVaultPath("Projects/Ideas.md"), "Projects/Ideas.md");
  assert.equal(vault.normalizeVaultPath("../outside.md"), null);
  assert.equal(vault.normalizeVaultPath("C:\\Users\\person\\note.md"), null);
  assert.equal(vault.normalizeVaultPath("folder//note.md"), null);
  assert.equal(vault.isMarkdownVaultPath(".obsidian/config.md"), false);
  assert.equal(vault.isMarkdownVaultPath("images/photo.png"), false);
  assert.deepEqual({ ...vault.createVaultRecord("Folder/Note.md", "hello") }, { path: "Folder/Note.md", title: "Note", body: "hello", size: 5 });
  assert.equal(vault.createVaultRecord("large.md", "x".repeat(2 * 1024 * 1024 + 1)), null);
});

test("safe Markdown preview escapes raw HTML and only links HTTP(S)", () => {
  const rendered = markdown.renderSafeMarkdown('<script>alert(1)</script>\n\n[ok](https://example.org) [bad](javascript:alert(1))');
  assert.match(rendered, /&lt;script&gt;/);
  assert.doesNotMatch(rendered, /<script>/);
  assert.match(rendered, /href="https:\/\/example.org"/);
  assert.doesNotMatch(rendered, /href="javascript:/);
});

test("GitHub result mapping accepts only valid canonical GitHub repository data", () => {
  const mapped = github.mapGitHubRepository({
    full_name: "rust-lang/rust-analyzer", html_url: "https://github.com/rust-lang/rust-analyzer",
    description: "Rust language server", stargazers_count: 15000, language: "Rust",
    pushed_at: "2025-01-01T00:00:00Z", license: { spdx_id: "MIT" },
    default_branch: "main", topics: ["rust", "language-server", "invalid topic"], owner: { login: "rust-lang" },
  });
  assert.equal(mapped.fullName, "rust-lang/rust-analyzer");
  assert.equal(mapped.stars, 15000);
  assert.deepEqual(Array.from(mapped.topics), ["rust", "language-server"]);
  assert.equal(github.mapGitHubRepository({ full_name: "evil/repo", html_url: "https://github.evil/repo" }), null);
  assert.equal(github.mapGitHubRepository({ full_name: "../repo", html_url: "https://github.com/../repo" }), null);
});

test("UTF-8 Base64 preserves non-ASCII text and rejects malformed input", () => {
  const encoded = hashes.encodeBase64Utf8("Hello 🌱 — Omen");
  assert.equal(hashes.decodeBase64Utf8(encoded), "Hello 🌱 — Omen");
  assert.throws(() => hashes.decodeBase64Utf8("not a base64 value!"), /valid standard Base64/);
  assert.throws(() => hashes.decodeBase64Utf8("/w=="), /valid standard Base64|encoded data/);
});
