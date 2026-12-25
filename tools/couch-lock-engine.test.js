const test = require("node:test");
const assert = require("node:assert/strict");
const math = require("../js/couch-lock-engine.js");

const config = {
  symbols: ["leaf","bud","bong","papers","jar","grinder","crown","dog"],
  min: 5,
  pay: {leaf:1.46,bud:1.94,bong:2.43,papers:2.92,jar:3.89,grinder:4.86,crown:5.83,dog:7.29},
  tiers: [[5,1],[6,1.4],[7,2],[8,3],[10,5],[12,8],[15,13],[20,22],[25,38],[30,65],[36,110],[49,200]]
};

test("7x7 all-one-symbol board is one connected 49-cell cluster", () => {
  const board = Array(49).fill("leaf");
  const groups = math.findClusters(board, config);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].size, 49);
  assert.equal(groups[0].cells.length, 49);
});

test("cluster payout uses the displayed base value and rounds to cents", () => {
  assert.equal(math.groupPayout({symbol:"leaf",size:5},1,config),1.46);
  assert.equal(math.groupPayout({symbol:"leaf",size:5},0.2,config),0.29);
});

test("orthogonal-only cluster rules do not join diagonal symbols", () => {
  const board = Array.from({length:49}, (_,i) => ["leaf","bud","bong","papers"][(i%7 + Math.floor(i/7))%4]);
  assert.equal(math.findClusters(board, config).length, 0);
});

test("tumble preserves surviving symbol order and fills every vacancy", () => {
  const board = Array.from({length:49}, (_,i) => "s"+i);
  const next = math.tumble(board, [0,7,8], config, () => 0);
  assert.equal(next.length, 49);
  assert.ok(next.every(Boolean));
  assert.equal(next[6], "s6");
  assert.equal(next[13], "s13");
  assert.equal(next[14], "s14");
});

test("round resolver returns a replayable event sequence and enforces win cap", () => {
  const capConfig = {...config, tiers: [[5, 20000]]};
  const result = math.createRound(capConfig, 1, {rng: () => 0});
  assert.equal(result.initialBoard.length, 49);
  assert.equal(result.finalBoard.length, 49);
  assert.equal(result.cascades.length, 1);
  assert.equal(result.cascades[0].groups[0].size, 49);
  assert.equal(result.totalWin, 1000);
  assert.equal(result.capMultiplier, 1000);
  assert.equal(result.cascades[0].nextBoard.length, 49);
});


test("round cap matches the published 1,000× maximum and clamps accumulated cascades", () => {
  const capConfig = {...config, tiers: [[5, 20000]]};
  const result = math.createRound(capConfig, 2, {rng: () => 0});
  assert.equal(math.WIN_CAP, 1000);
  assert.equal(result.totalWin, 2000);
  assert.equal(result.capMultiplier, 1000);
});

test("empty and non-winning boards produce no cascade events", () => {
  const board = Array.from({length:49}, (_,i) => ["leaf","bud","bong","papers"][(i%7 + Math.floor(i/7))%4]);
  assert.deepEqual(math.findClusters(board, config), []);
});

test("cluster groups partition every qualifying connected component without duplicate cells", () => {
  const board = Array(49).fill("leaf");
  for (let i=0;i<7;i++) board[i]="bud";
  const groups = math.findClusters(board, config);
  assert.equal(groups.length, 2);
  const cells = groups.flatMap(group => group.cells);
  assert.equal(new Set(cells).size, cells.length);
  assert.deepEqual(groups.map(group=>group.size).sort((a,b)=>a-b), [7,42]);
});

test("round resolver rejects missing symbols, invalid wagers and malformed configuration", () => {
  assert.throws(() => math.createRound(null, 1), /valid symbol configuration/);
  assert.throws(() => math.createRound(config, 0), /Wager must be positive/);
  assert.throws(() => math.createRound({...config,symbols:[]}, 1), /valid symbol configuration/);
});
