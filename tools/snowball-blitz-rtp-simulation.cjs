"use strict";
const assert = require("node:assert/strict");
const SYMBOLS = ["star","snowflake","pinecone","crescent","mitten","cocoa","bell","lantern","fox","owl","wolf","crown","orb","chest"];
const PAY = {star:.073,snowflake:.092,pinecone:.110,crescent:.119,mitten:.138,cocoa:.156,bell:.165,lantern:.193,fox:.211,owl:.238,wolf:.266,crown:.303,orb:.339,chest:.376};
const SPINS = 500000, FREE_SPINS = 10, SCATTER_RATE = .03, WILD_RATE = .01, FREE_SPIN_MULTIPLIER = 2, MAX_WIN_MULTIPLIER = 500, SEED = 0xdecafbad;
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) / 4294967296; };
}
function makeBoard(random) {
  const board = [];
  for (let i = 0; i < 15; i += 1) {
    const roll = random();
    if (roll < SCATTER_RATE) board.push("scatter");
    else if (roll < SCATTER_RATE + WILD_RATE) board.push("wild");
    else board.push(SYMBOLS[Math.floor(random() * SYMBOLS.length)]);
  }
  return board;
}
function evaluate(board, multiplier = 1) {
  const counts = Object.create(null); let wilds = 0, scatters = 0;
  for (const symbol of board) {
    if (symbol === "wild") wilds += 1;
    else if (symbol === "scatter") scatters += 1;
    else counts[symbol] = (counts[symbol] || 0) + 1;
  }
  const target = Object.keys(counts).filter(symbol => counts[symbol] + wilds >= 3).sort((a, b) => PAY[b] - PAY[a])[0];
  let win = 0;
  if (target) win += PAY[target] * Math.min(counts[target] + wilds, 5) * multiplier;
  for (const [symbol, count] of Object.entries(counts)) if (symbol !== target && count >= 3) win += PAY[symbol] * Math.min(count, 5) * multiplier;
  return { win, scatters };
}
function simulate() {
  const random = seededRandom(SEED); let totalWin = 0, baseWin = 0, bonusWin = 0, bonusTriggers = 0;
  for (let spin = 0; spin < SPINS; spin += 1) {
    const base = evaluate(makeBoard(random)); baseWin += base.win; let roundWin = base.win;
    if (base.scatters >= 3) {
      bonusTriggers += 1; let featureWin = 0;
      for (let freeSpin = 0; freeSpin < FREE_SPINS; freeSpin += 1) featureWin += evaluate(makeBoard(random), FREE_SPIN_MULTIPLIER).win;
      featureWin = Math.min(featureWin, MAX_WIN_MULTIPLIER); bonusWin += featureWin; roundWin += featureWin;
    }
    totalWin += Math.min(roundWin, MAX_WIN_MULTIPLIER);
  }
  return {
    seed: "0x" + SEED.toString(16), paidSpins: SPINS, freeSpinsPerTrigger: FREE_SPINS,
    scatterRate: SCATTER_RATE, wildRate: WILD_RATE, freeSpinMultiplier: FREE_SPIN_MULTIPLIER,
    bonusTriggerRatePercent: Number((bonusTriggers / SPINS * 100).toFixed(4)),
    baseRtpPercent: Number((baseWin / SPINS * 100).toFixed(4)),
    bonusContributionPercent: Number((bonusWin / SPINS * 100).toFixed(4)),
    totalRtpPercent: Number((totalWin / SPINS * 100).toFixed(4))
  };
}
const result = simulate();
console.log(JSON.stringify(result, null, 2));
assert.ok(result.totalRtpPercent >= 96.45 && result.totalRtpPercent <= 96.55, "Snowball Blitz RTP must stay in the 96.50% ±0.05% design band.");
