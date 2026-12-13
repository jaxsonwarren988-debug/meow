import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

const root = path.resolve(new URL("..", import.meta.url).pathname);
function loadStore() {
  const source = fs.readFileSync(path.join(root, "src/lib/app-store.ts"), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const sandbox = { exports: {} };
  vm.runInNewContext(js, sandbox, { timeout: 1000 });
  return sandbox.exports.STORE_APPS;
}

test("all App Store entries have unique ids, safe URLs, and resolvable local routes", () => {
  const apps = loadStore();
  assert.ok(apps.length >= 100, `expected a broad catalog, found ${apps.length}`);
  const ids = apps.map((app) => app.id);
  assert.equal(new Set(ids).size, ids.length, "App Store ids must be unique");
  const missingRoutes = [];
  const invalidUrls = [];
  for (const app of apps) {
    assert.equal(typeof app.name, "string");
    if (app.url.startsWith("/") && !app.url.startsWith("//")) {
      const pathname = app.url.split(/[?#]/)[0].replace(/\/$/, "") || "/";
      const exactPage = path.join(root, "src/app", pathname === "/" ? "page.tsx" : `${pathname.slice(1)}/page.tsx`);
      const dynamicRoute = path.join(root, "src/app", pathname.slice(1), "[[...path]]/route.ts");
      const catchAllRoute = path.join(root, "src/app", pathname.slice(1), "[...path]/route.ts");
      if (![exactPage, dynamicRoute, catchAllRoute].some((file) => fs.existsSync(file))) missingRoutes.push({ id: app.id, url: app.url });
      continue;
    }
    try {
      const url = new URL(app.url);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) invalidUrls.push({ id: app.id, url: app.url });
    } catch { invalidUrls.push({ id: app.id, url: app.url }); }
  }
  assert.deepEqual(missingRoutes, []);
  assert.deepEqual(invalidUrls, []);
});

test("the 555-game catalog has unique safe launch paths and a local thumbnail for each title", () => {
  const games = JSON.parse(fs.readFileSync(path.join(root, "public/books/gmes.json"), "utf8"));
  assert.equal(games.length, 555);
  const filenames = games.map((game) => game.file_name);
  assert.equal(new Set(filenames).size, filenames.length, "game file names must be unique");
  const invalid = games.filter((game) =>
    typeof game.title !== "string" || !game.title.trim() ||
    typeof game.file_name !== "string" || game.file_name.startsWith("/") || game.file_name.includes("..") || game.file_name.includes("\\") ||
    typeof game.thumb !== "string" || game.thumb.startsWith("/") || game.thumb.includes("..") ||
    !fs.existsSync(path.join(root, "public/books", game.thumb))
  );
  assert.deepEqual(invalid.map((game) => game.file_name), []);
});

test("proxied game content is sandboxed away from the Omen origin and has a graceful timeout page", () => {
  const library = fs.readFileSync(path.join(root, "src/components/books-catalog.tsx"), "utf8");
  const console = fs.readFileSync(path.join(root, "src/components/lumen-play.tsx"), "utf8");
  const proxy = fs.readFileSync(path.join(root, "src/app/g/[...path]/route.ts"), "utf8");
  for (const source of [library, console]) {
    assert.match(source, /sandbox="allow-scripts[^\"]*"/);
    assert.doesNotMatch(source, /sandbox="[^"]*allow-same-origin/);
  }
  assert.match(proxy, /Game temporarily unavailable/);
  assert.match(proxy, /Try game provider directly/);
  assert.match(proxy, /Content-Security-Policy/);
});
