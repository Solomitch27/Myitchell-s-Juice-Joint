const test = require("node:test");
const assert = require("node:assert/strict");
const Engine = require("../js/bio-hazard-engine.js");

test("Bio Hazard remains a 6x5 scatter-pays game with 8-symbol wins", () => {
  assert.equal(Engine.CONFIG.cols, 6);
  assert.equal(Engine.CONFIG.rows, 5);
  assert.equal(Engine.CONFIG.minMatch, 8);
  assert.equal(Engine.CONFIG.maxWin, 10000);
});

test("free-spin multipliers accumulate and apply to the current and later wins", () => {
  const first = Engine.settleFreeSpin({ hit: true, baseWin: 10, multiplierSum: 5 }, 0);
  assert.deepEqual(first, { payout: 50, stickyMultiplier: 5, multiplier: 5, collected: 5 });

  const second = Engine.settleFreeSpin({ hit: true, baseWin: 10, multiplierSum: 3 }, first.stickyMultiplier);
  assert.deepEqual(second, { payout: 80, stickyMultiplier: 8, multiplier: 8, collected: 3 });

  const third = Engine.settleFreeSpin({ hit: true, baseWin: 4, multiplierSum: 0 }, second.stickyMultiplier);
  assert.deepEqual(third, { payout: 32, stickyMultiplier: 8, multiplier: 8, collected: 0 });
});

test("multipliers on a non-winning free spin are not collected", () => {
  const settled = Engine.settleFreeSpin({ hit: false, baseWin: 0, multiplierSum: 1000 }, 7);
  assert.deepEqual(settled, { payout: 0, stickyMultiplier: 7, multiplier: 7, collected: 0 });
});

test("sticky multiplier remains collected when a win is capped", () => {
  const settled = Engine.settleFreeSpin({ hit: true, baseWin: 100, multiplierSum: 4 }, 6, 250);
  assert.deepEqual(settled, { payout: 250, stickyMultiplier: 10, multiplier: 10, collected: 4 });
});

test("each new free-spin feature starts with a fresh sticky multiplier", () => {
  const firstFeature = Engine.settleFreeSpin({ hit: true, baseWin: 1, multiplierSum: 12 }, 0);
  const secondFeature = Engine.settleFreeSpin({ hit: true, baseWin: 1, multiplierSum: 2 }, 0);
  assert.equal(firstFeature.stickyMultiplier, 12);
  assert.equal(secondFeature.stickyMultiplier, 2);
});

test("seeded free-spin rounds expose their sticky multiplier accounting", () => {
  const result = Engine.playFreeSpins(Engine.mulberry32(20261221), 1, 15, 15000, 1);
  assert.equal(result.spinsPlayed >= 15, true);
  assert.equal(Number.isFinite(result.payout), true);
  assert.equal(Number.isFinite(result.stickyMultiplier), true);
  assert.equal(Number.isFinite(result.multiplierCollected), true);
  assert.equal(result.stickyMultiplier, result.multiplierCollected);
});

test("100x and 250x bonus buys use separately calibrated scaling and disclose the correct cost", () => {
  const standard = Engine.simulateBonusBuy({ features: 100, seed: 20261223, costMultiplier: 100 });
  const breach = Engine.simulateBonusBuy({ features: 100, seed: 20261223, costMultiplier: 250 });
  assert.equal(standard.wagered, 10000);
  assert.equal(breach.wagered, 25000);
  assert.equal(breach.scale, standard.scale * 2.7626);
  assert.equal(breach.rtp, breach.returned / breach.wagered);
  assert.equal(Number.isFinite(breach.rtp), true);
});

test("Bio Hazard uses the agreed 10,000x maximum win cap", () => {
  assert.equal(Engine.CONFIG.maxWin, 10000);
});

test("RTP simulation totals use the same capped returns that paid spins award", () => {
  const result = Engine.simulate({ spins: 100, seed: 20261223, bet: 1, maxWin: 1 });
  assert.ok(result.totalReturn <= result.wagered);
  assert.equal(result.totalReturn, result.baseReturn + result.scatterReturn + result.bonusReturn);
  assert.equal(result.rtp, result.totalReturn / result.wagered);
});

test("tumble records each cascade board and its winning cells", () => {
  const result = Engine.tumble(() => 0, 1, Engine.CONFIG.baseScale, 10000);
  assert.ok(Array.isArray(result.steps));
  assert.equal(result.steps.length, result.cascades);
  assert.ok(result.steps.length > 0);
  for (const step of result.steps) {
    assert.equal(step.board.length, 5);
    assert.equal(step.board.every(row => row.length === 6), true);
    assert.ok(Array.isArray(step.wins));
    assert.ok(step.wins.length >= 8);
    assert.equal(step.nextBoard.length, 5);
  }
});

test("Bio Hazard replaces all card ranks with the nine custom lab pay symbols", () => {
  const expected = ["radioactiveBarrel","hazmatSuit","mutantSkull","containmentCore","testTube","petriDish","hazardTape","syringe","gasMaskFilter"];
  for (const id of expected) {
    assert.ok(Engine.CONFIG.weights[id] > 0, id+" has a configured weight");
    assert.ok(Array.isArray(Engine.CONFIG.pay[id]), id+" has a paytable");
  }
  for (const rank of ["A","K","Q","J","10"]) {
    assert.equal(Object.hasOwn(Engine.CONFIG.weights, rank), false);
    assert.equal(Object.hasOwn(Engine.CONFIG.pay, rank), false);
  }
});

test("custom symbol probabilities retain the calibrated total and four high-pay slots", () => {
  const weights = Engine.CONFIG.weights;
  const high = ["radioactiveBarrel","hazmatSuit","mutantSkull","containmentCore"];
  const low = ["testTube","petriDish","hazardTape","syringe","gasMaskFilter"];
  assert.equal(high.reduce((sum,id)=>sum+weights[id],0), 0.675);
  assert.ok(Math.abs(low.reduce((sum,id)=>sum+weights[id],0)-0.28899085307753)<1e-12);
  assert.ok(Math.abs(Object.values(weights).reduce((sum,n)=>sum+n,0)+Engine.CONFIG.wildChance+Engine.CONFIG.scatterChance+Engine.CONFIG.multiplierChance-1)<1e-12);
  assert.equal(new Set(high.map(id=>Engine.CONFIG.pay[id].join(","))).size, 4);
});
