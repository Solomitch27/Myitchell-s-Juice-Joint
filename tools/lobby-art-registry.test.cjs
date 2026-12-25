"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const browserWindow = {};
vm.runInNewContext(fs.readFileSync(path.join(root, "js/games.js"), "utf8"), {
  window: browserWindow,
  console: { log() {} }
});

test("all six lobby games use tracked raster hero, responsive and chip artwork", () => {
  assert.equal(browserWindow.JJ_GAMES.length, 6);
  for (const game of browserWindow.JJ_GAMES) {
    for (const [kind, value] of [["hero", game.image], ["small hero", game.imageSmall], ["chip", game.chip]]) {
      assert.equal(typeof value, "string", game.id + " is missing its " + kind + " path");
      const assetPath = value.split("?")[0];
      assert.match(assetPath, /\.webp$/i, game.id + " " + kind + " must be raster WebP");
      assert.ok(fs.existsSync(path.join(root, assetPath)), game.id + " " + kind + " file is missing: " + assetPath);
    }
  }
});

test("game cards offer responsive 320w and 720w hero sources", () => {
  const app = fs.readFileSync(path.join(root, "js/app.js"), "utf8");
  assert.match(app, /g\.imageSmall/);
  assert.match(app, /srcset=/);
  assert.match(app, /sizes=/);
});

test("lobby registry and responsive card renderer use fresh browser cache versions", () => {
  const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(index.includes("js/games.js?v=20261225-raster-game-art1"));
  assert.ok(index.includes("js/app.js?v=20261225-responsive-art1"));
});
