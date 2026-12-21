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
