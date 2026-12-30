"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const multi = read("js/multi-slot-demo.js");
const css = read("css/style.css");
const index = read("index.html");
const config = multi.match(/const CONFIG = \{([\s\S]*?)\n  \};/)?.[1] || "";
test("all multi-slot cabinets use local WebP cabinet and symbol artwork", () => {
  assert.ok(config.includes('cabinet:"assets/optimized/neon-couch-lock-lounge.webp"'));
  assert.ok(config.includes('cabinet:"assets/optimized/solo-stash-cabinet.webp"'));
  assert.ok(config.includes('cabinet:"assets/optimized/neon-christmas-heist-slot-machine-1-.webp"'));
  assert.ok(config.includes('art:"../assets/symbols/couch-lock-real-art.webp"'));
  assert.ok(config.includes('art:"../assets/optimized/solo-stash-symbol-atlas.webp"'));
  assert.ok(config.includes('art:"../assets/optimized/christmas-heist-symbol-atlas.webp"'));
  assert.doesNotMatch(config, /https?:\/\//, "multi-slot runtime config must not depend on remote image URLs");
  for (const asset of [
    "assets/optimized/neon-couch-lock-lounge.webp",
    "assets/optimized/solo-stash-cabinet.webp",
    "assets/optimized/neon-christmas-heist-slot-machine-1-.webp",
    "assets/optimized/solo-stash-symbol-atlas.webp",
    "assets/optimized/christmas-heist-symbol-atlas.webp",
    "assets/symbols/couch-lock-real-art.webp",
    "assets/symbols/bio-hazard-art-atlas.webp",
    "assets/optimized/neon-biohazard-slot-machine-interface-1-.webp"
  ]) assert.ok(fs.existsSync(path.join(root, asset)), "missing local artwork: " + asset);
});
test("raster sprite URL resolves from the Pages project root", () => {
  assert.ok(multi.includes("--sprite-image:url('+active.art+')"));
  assert.ok(css.includes("background-image:var(--sprite-image"));
  assert.ok(css.includes("bio-hazard-art-atlas.webp"));
  assert.ok(!css.includes("bio-hazard-art-atlas.svg"), "obsolete SVG atlas override must not shadow the local WebP atlas");
  assert.ok(!css.includes("Neon%20Mad%20Scientist%20in%20the%20Lab.png"));
});
test("local cabinet CSS and runtime cache versions are active", () => {
  assert.ok(css.includes("neon-biohazard-slot-machine-interface-1-.webp"));
  assert.ok(index.includes("css/style.css?v=20261226-local-game-art1"));
  assert.ok(index.includes("js/multi-slot-demo.js?v=20261226-local-game-art1"));
});
