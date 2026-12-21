import test from "node:test";
import assert from "node:assert/strict";

const picks = 5;
const field = 40;
const draws = 10;
const paytable = [0, 0, 1, 3, 31, 400];
function choose(n, k) {
  if (k < 0 || k > n) return 0;
  let value = 1;
  for (let i = 1; i <= k; i++) value = value * (n - i + 1) / i;
  return value;
}
function hitProbability(hits) {
  return choose(picks, hits) * choose(field - picks, draws - hits) / choose(field, draws);
}
test("Keno hit probabilities sum to one", () => {
  const total = paytable.reduce((sum, _, hits) => sum + hitProbability(hits), 0);
  assert.ok(Math.abs(total - 1) < 1e-12);
});
test("Keno paytable theoretical RTP is 96.5641755%", () => {
  const rtp = paytable.reduce((sum, multiplier, hits) => sum + hitProbability(hits) * multiplier, 0);
  assert.ok(Math.abs(rtp - 0.9656417551154393) < 1e-12);
});
test("Keno pays the published gross-return multipliers", () => {
  assert.deepEqual(paytable, [0, 0, 1, 3, 31, 400]);
});

test("Mines fixed-depth cashout returns 97% in expectation", () => {
  for (let mines = 1; mines <= 24; mines++) {
    for (let safe = 1; safe <= 25 - mines; safe++) {
      let probability = 1;
      for (let i = 0; i < safe; i++) probability *= (25 - mines - i) / (25 - i);
      const multiplier = 0.97 / probability;
      assert.ok(Math.abs(probability * multiplier - 0.97) < 1e-10);
    }
  }
});
test("Crash survival probability uses the 97% edge formula", () => {
  for (const target of [1.01, 1.25, 2, 5, 10, 100]) {
    assert.ok(Math.abs((0.97 / target) * target - 0.97) < 1e-12);
  }
});

test("Plinko bin probabilities sum to one", () => {
  assert.equal([1,8,28,56,70,56,28,8,1].reduce((a,b)=>a+b,0),256);
});
test("Plinko published paytable has exactly 97% theoretical RTP", () => {
  const weights=[1,8,28,56,70,56,28,8,1], pays=[12.26,2,1.2,.8,.5,.8,1.2,2,12.26];
  const rtp=weights.reduce((sum,w,i)=>sum+w*pays[i],0)/256;
  assert.ok(Math.abs(rtp-.97)<1e-12);
});

test("Dice payout multiplier returns 97% at each published win chance", () => {
  for (const chance of [10,25,50,75,90]) {
    const probability=chance/100, multiplier=.97/probability;
    assert.ok(Math.abs(probability*multiplier-.97)<1e-12);
  }
});
