import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function loadModule(path) {
  const source = fs.readFileSync(new URL(path, import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const sandbox = { exports: {}, structuredClone };
  vm.runInNewContext(js, sandbox, { timeout: 1000 });
  return sandbox.exports;
}
const state = loadModule("../src/lib/first-party-plugin-state.ts");
const manifests = loadModule("../src/lib/first-party-plugins.ts");

test("bundled plugin manifests are versioned and specify permissions/settings/lifecycle", () => {
  assert.equal(manifests.FIRST_PARTY_PLUGINS.length, 4);
  for (const plugin of manifests.FIRST_PARTY_PLUGINS) {
    assert.equal(plugin.apiVersion, 1);
    assert.ok(plugin.source);
    assert.ok(plugin.requestedCapabilities.length);
    assert.ok(plugin.settingsSchema.length);
    assert.deepEqual([...plugin.lifecycle], ["load", "enable", "configure", "disable", "uninstall"]);
  }
});

test("first-party plugins install, enable, disable, and uninstall independently", () => {
  let store = state.normalizePluginStore(null);
  store = state.togglePlugin(store, "focus-widget");
  assert.equal(store.entries["focus-widget"].enabled, true);
  assert.equal(store.entries["world-clock-widget"].enabled, false);
  store = state.togglePlugin(store, "focus-widget");
  assert.equal(store.entries["focus-widget"].enabled, false);
  store = state.uninstallPlugin(store, "wallpaper-pack");
  assert.equal(JSON.stringify(store.entries["wallpaper-pack"]), JSON.stringify({ installed: false, enabled: false, settings: {} }));
  store = state.normalizePluginStore(store);
  assert.equal(JSON.stringify(store.entries["wallpaper-pack"]), JSON.stringify({ installed: false, enabled: false, settings: {} }));
  store = state.installPlugin(store, "wallpaper-pack");
  assert.equal(JSON.stringify(store.entries["wallpaper-pack"]), JSON.stringify({ installed: true, enabled: false, settings: { preset: "mist" } }));
});

test("persisted plugin settings are normalized and unknown capabilities cannot appear", () => {
  const normalized = state.normalizePluginStore({ apiVersion: 1, entries: {
    "focus-widget": { installed: true, enabled: true, settings: { minutes: 99999, extra: "ignored" } },
    "world-clock-widget": { installed: true, enabled: true, settings: { timezone: "../../etc/passwd" } },
    "wallpaper-pack": { installed: true, enabled: true, settings: { preset: "remote-script" } },
    "attacker-plugin": { installed: true, enabled: true, settings: { code: "bad" } },
  } });
  assert.deepEqual({ ...normalized.entries["focus-widget"].settings }, { minutes: 180 });
  assert.deepEqual({ ...normalized.entries["world-clock-widget"].settings }, { timezone: "America/Chicago" });
  assert.deepEqual({ ...normalized.entries["wallpaper-pack"].settings }, { preset: "mist" });
  assert.deepEqual({ ...normalized.entries["quick-notes-widget"].settings }, { note: "" });
  assert.equal(Object.hasOwn(normalized.entries, "attacker-plugin"), false);
});

test("quick notes are bounded, plain-text settings and persist through plugin normalization", () => {
  const note = "A private scratchpad.\n" + "x".repeat(2000);
  const normalized = state.normalizePluginStore({ apiVersion: 1, entries: {
    "quick-notes-widget": { installed: true, enabled: true, settings: { note, html: "<script>bad()</script>" } },
  } });
  assert.equal(normalized.entries["quick-notes-widget"].settings.note.length, 1600);
  assert.equal(normalized.entries["quick-notes-widget"].settings.note.startsWith("A private scratchpad.\n"), true);
  assert.equal(Object.hasOwn(normalized.entries["quick-notes-widget"].settings, "html"), false);
});
