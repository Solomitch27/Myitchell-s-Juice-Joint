"use strict";
const fs=require("node:fs");
const assert=require("node:assert/strict");
const read=p=>fs.readFileSync(p,"utf8");
const app=read("js/app.js"),games=read("js/games.js"),demo=read("js/demo-slot.js");
const engine=read("js/bio-hazard-engine.js"),multi=read("js/multi-slot-demo.js");
const css=read("css/style.css"),index=read("index.html");
assert.ok(app.includes('type="submit">SAVE MY PROFILE'),"profile save form must exist");
assert.ok(!app.includes('#jj-profile-save").onclick'),"profile save must have one submit handler");
for(const id of ["couch-lock","solos-stash","christmas-heist","bio-hazard","snowball-blitz","midnight-blackjack"]){
  assert.ok(fs.existsSync("assets/chips/"+id+".svg"),"missing dedicated lobby chip: "+id);
  assert.ok(games.includes("assets/chips/"+id+".svg"),"game registry must use dedicated chip: "+id);
}
assert.ok(fs.existsSync("assets/symbols/bio-hazard-art-atlas.webp"),"original Bio Hazard 3×4 atlas must exist");
assert.ok(demo.includes("jj-bio-sprite"),"Bio Hazard tiles must render the original sprite atlas");
assert.ok(demo.includes('SPRITE={wild:0,scatter:1,barrel:2,mask:3,flask:4,specimen:5,injector:6,A:7,K:8,Q:9,J:10,"10":11'),"Bio Hazard sprite map must match the 3×4 art");
assert.ok(css.includes("bio-hazard-art-atlas.webp"),"Bio Hazard CSS must use the original art atlas");
assert.ok(css.includes("dedicated finished cabinet pass"),"Bio Hazard cabinet finishing styles must be present");
assert.ok(demo.includes("Engine.playFreeSpins"),"Bio Hazard 100× buy must use the bonus engine");
assert.ok(demo.includes("animateBoard(result.board"),"Bio Hazard paid spins must animate their final board");
assert.ok(engine.includes("board:lastBoard"),"bonus engine must return its final board");
assert.ok(multi.includes("jj-multi-reel-strip"),"multi-game slots must use reel strips");
assert.ok(multi.includes("win.dataset.game=id"),"cabinet must set game-specific styling identity");
assert.ok(multi.includes("Hold & Win feature; expanding wilds are not active yet"),"Christmas Heist description must match its implemented feature");
assert.ok(css.includes("@keyframes jj-column-spin"),"reels must use column motion");
assert.ok(css.includes("prefers-reduced-motion:reduce"),"reduced-motion support must exist");
assert.ok(css.includes('#jj-multi-cabinet .jj-multi-window:not([data-game="couch-lock"])'),"Solo and Christmas must have shared cabinet styling");
assert.ok(index.includes("css/style.css?v=20261221-biofinish1"),"updated styles must bypass stale caches");
console.log("Site smoke checks passed: profile, game chips, Bio Hazard atlas/bonus, cabinet routing, and reel motion.");
