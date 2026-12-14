import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");
const wallpaperSource = read("../src/lib/wallpapers.ts");
const wallpaperJs = ts.transpileModule(wallpaperSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const sandbox = { exports: {} };
vm.runInNewContext(wallpaperJs, sandbox, { timeout: 1000 });
const { WALLPAPERS, getWallpaper } = sandbox.exports;

const hashFile = (path) => crypto.createHash("sha256").update(fs.readFileSync(path)).digest("hex");

test("curated wallpaper IDs resolve to distinct existing image assets", () => {
  assert.equal(WALLPAPERS.length, 10);
  assert.equal(new Set(WALLPAPERS.map((wallpaper) => wallpaper.id)).size, WALLPAPERS.length);
  const previewHashes = new Set();
  for (const wallpaper of WALLPAPERS) {
    assert.ok(getWallpaper(wallpaper.id));
    assert.match(wallpaper.id, /^[a-z0-9-]+$/);
    for (const key of ["thumb", "preview", "poster"]) {
      const asset = new URL(`../public${wallpaper[key]}`, import.meta.url);
      assert.ok(fs.existsSync(asset), `${wallpaper.id} has a ${key} asset`);
    }
    previewHashes.add(hashFile(new URL(`../public${wallpaper.preview}`, import.meta.url)));
  }
  assert.equal(previewHashes.size, WALLPAPERS.length, "each wallpaper preview has unique image bytes");
});

test("wallpaper stage paints the selected catalog asset and uses an item-specific missing-asset fallback", () => {
  const stage = read("../src/components/wallpaper-stage.tsx");
  assert.match(stage, /selected\?\.preview/);
  assert.match(stage, /selected\?\.poster/);
  assert.match(stage, /data-wallpaper=\{preferences\.id\}/);
  assert.match(stage, /wallpaperFallback\(selected\?\.color, targetImage/);
  assert.match(stage, /setFailedImage\(targetImage\)/);
  assert.doesNotMatch(stage, /onError=\{\(e\) => \{[\s\S]{0,180}aurora-preview\.webp/);
  const studio = read("../src/components/wallpaper-studio.tsx");
  assert.match(studio, /onError=\{\(e\) => \{ e\.currentTarget\.hidden = true; e\.currentTarget\.parentElement\?\.classList\.add\("is-missing"\); \}\}/);
  assert.match(studio, /Restore default wallpaper/);
  assert.match(studio, /background: w\.poster/);
  assert.match(studio, /id: w\.id/);
  assert.match(read("../src/components/galaxy-provider.tsx"), /localStorage\.setItem\(STORAGE_KEY, serialized\)/);
  assert.match(studio, /...s\.wallpaper, \.\.\.DEFAULT_WALLPAPER/);
});

test("homepage opens a keyboard-accessible simulated startup menu with all four working destinations", () => {
  const home = read("../src/app/page.tsx");
  const menu = read("../src/components/startup-menu.jsx");
  assert.match(home, /StartupMenu/);
  assert.doesNotMatch(home, /<Landing\s*\/>/);
  for (const text of ["Start the web OS", "Start in Safe Mode", "System Diagnostics", "Recovery and Settings"]) assert.ok(menu.includes(text));
  for (const route of ["/os", "/os?safeMode=1", "/lethe", "/settings"]) assert.ok(menu.includes(route));
  for (const key of ["ArrowDown", "ArrowUp", "Escape", "Enter"]) assert.ok(menu.includes(key));
  assert.match(menu, /does not boot or change your computer/);
  assert.match(menu, /Wait for saved settings to finish loading/);
  assert.match(menu, /focusOption\(next\)/);
  assert.match(menu, /setSafeMode\(true\)/);
  const css = read("../src/app/startup-menu.css");
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /:root\[data-safe-mode="on"\]/);
});

test("stuck toast animation is limited to visible notifications and uses neutral status icon", () => {
  const styles = read("../src/app/v12-omen.css");
  const provider = read("../src/components/galaxy-provider.tsx");
  assert.match(styles, /\.galaxy-toast\.show\{animation:toast-in/);
  assert.doesNotMatch(styles, /\.galaxy-toast\{animation:toast-in/);
  assert.match(provider, /<Icon name="info" size=\{16\} \/>/);
  assert.match(provider, /setToast\(""\), 3200\)/);
});

test("wallpaper motion and image loading are suspended on the startup screen and in safe mode", () => {
  const provider = read("../src/components/galaxy-provider.tsx");
  const stage = read("../src/components/wallpaper-stage.tsx");
  const globalStyles = read("../src/app/v10-mint.css");
  assert.match(provider, /pathname !== "\/" && !safeModeRoute && <WallpaperStage/);
  assert.match(provider, /useSyncExternalStore\(subscribeStartupMode, isSafeMode, getStartupModeServerSnapshot\)/);
  assert.match(read("../src/lib/startup-mode.js"), /window\.location\.search/);
  assert.match(stage, /if \(embedded \|\| suspend\) return null/);
  assert.match(stage, /!suspend && !embedded && Boolean\(videoSource\)/);
  assert.match(globalStyles, /body\{background-color:#070a14;background-image:none\}/);
});

test("Safe Mode is driven by the startup-mode store and launcher iconography stays vector-based", async () => {
  const mode = await import("../src/lib/startup-mode.js");
  const originalWindow = globalThis.window;
  let callbacks = 0;
  globalThis.window = {
    location: { search: "?safeMode=1" },
    addEventListener() {},
    removeEventListener() {},
  };
  try {
    assert.equal(mode.isSafeMode(), true);
    const unsubscribe = mode.subscribeStartupMode(() => { callbacks++; });
    mode.setSafeMode(false);
    assert.equal(mode.isSafeMode(), false);
    mode.setSafeMode(true);
    assert.equal(mode.isSafeMode(), true);
    assert.equal(callbacks, 2);
    unsubscribe();
  } finally {
    mode.setSafeMode(false);
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
  const desktop = read("../src/components/desktop.tsx");
  assert.match(desktop, /function AppGlyph\([\s\S]*?app-icon-unified/);
  assert.doesNotMatch(desktop.slice(desktop.indexOf("function AppGlyph"), desktop.indexOf("function FpsApplet")), /app\.icon/);
  assert.match(desktop, /<AppGlyph app=\{win\}/);
});
