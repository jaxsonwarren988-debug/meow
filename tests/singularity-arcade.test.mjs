import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

const manifest = JSON.parse(fs.readFileSync(new URL("../src/data/singularity-games.json", import.meta.url), "utf8"));
const root = new URL("../src/components/", import.meta.url);

test("Singularity Arcade manifest pins source, lists twelve unique local games, and declares JS modules", () => {
  assert.equal(manifest.manifestVersion, 1);
  assert.match(manifest.sourceCommit, /^[a-f0-9]{40}$/);
  assert.equal(manifest.games.length, 12);
  assert.equal(new Set(manifest.games.map((game) => game.id)).size, 12);
  for (const game of manifest.games) {
    assert.match(game.id, /^g-[a-z0-9]+$/);
    assert.ok(game.name && game.category && game.description && game.controls);
    assert.ok(["modern", "native", "extra"].includes(game.module));
    assert.match(game.exportName, /^G[A-Z0-9]/);
  }
});

test("game modules are JavaScript ES modules without upstream path aliases or network/eval hooks", async () => {
  for (const moduleName of ["modern", "native", "extra"]) {
    const file = `singularity-games-${moduleName}.js`;
    const path = new URL(file, root);
    const source = fs.readFileSync(path, "utf8");
    assert.match(source, /Transpiled to JavaScript modules/);
    assert.doesNotMatch(source, /@\/(?:ui|lib|os)\//);
    assert.doesNotMatch(source, /\beval\s*\(|\bnew Function\s*\(|\bfetch\s*\(/);
    assert.doesNotMatch(source, /:\s*(?:React\.)?(?:ReactNode|string|number|boolean)\b/);
    const imported = await import(pathToFileURL(path.pathname).href);
    for (const game of manifest.games.filter((item) => item.module === moduleName)) assert.equal(typeof imported[game.exportName], "function");
  }
});

test("arcade game chunks are only imported dynamically after a player opens a game", () => {
  const stage = fs.readFileSync(new URL("../src/components/singularity-arcade-stage.jsx", import.meta.url), "utf8");
  assert.match(stage, /import\("\.\/singularity-games-modern\.js"\)/);
  assert.match(stage, /import\("\.\/singularity-games-native\.js"\)/);
  assert.match(stage, /import\("\.\/singularity-games-extra\.js"\)/);
});
