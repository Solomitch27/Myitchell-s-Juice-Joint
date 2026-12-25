const test = require("node:test");
const assert = require("node:assert/strict");
const m = require("../js/juice-joint-dice-math.js");
const outcomes = Array.from({ length: 36 }, (_, i) => [1 + Math.floor(i / 6), 1 + i % 6]);
test("all market probabilities and approved gross returns", () => {
  for (const market of m.markets) {
    const winning = outcomes.filter(([a,b]) => m.wins(market.id,a,b));
    assert.equal(winning.length, market.ways, market.id);
    for (const [a,b] of winning) assert.equal(m.payout(market.id,10000,a,b), Math.round(10000 * 97 * 36 / (100 * market.ways)));
    const rtp = outcomes.reduce((s,[a,b]) => s + m.payout(market.id,10000,a,b),0) / (36 * 10000);
    assert.ok(Math.abs(rtp - .97) < .0001, market.id + ": " + rtp);
  }
});
test("seven loses low and high; double six equals exact twelve", () => {
  for (const [a,b] of outcomes) {
    if (a+b === 7) { assert.equal(m.wins("low",a,b),false); assert.equal(m.wins("high",a,b),false); }
    assert.equal(m.wins("exact-12",a,b), a===6 && b===6);
  }
  assert.equal(m.payout("double",1000,6,6),5820);
});
test("tickets settle overlapping winning markets once per selection", () => {
  assert.equal(m.settle([{id:"high",cents:1000},{id:"double",cents:1000},{id:"exact-12",cents:1000}],6,6),43068);
  assert.equal(m.settle([{id:"low",cents:1000}],3,4),0);
  assert.equal(m.ticketTotal([{id:"low",cents:50000}]),50000);
});
test("invalid and duplicate wagers and outcomes are rejected", () => {
  for (const ticket of [[{id:"low",cents:0}],[{id:"low",cents:50001}],[{id:"low",cents:100},{id:"low",cents:100}],[{id:"missing",cents:100}],[{id:"low",cents:NaN}],[{id:"low",cents:50000},{id:"high",cents:100}]]) assert.throws(() => m.ticketTotal(ticket));
  assert.throws(() => m.settle([],0,7));
  assert.throws(() => m.payout("low",1,1,1));
});
test("secure die rejection sampling excludes biased bytes", () => {
  const bytes = [255,252,251]; let calls=0;
  assert.equal(m.rollDie({ getRandomValues(buf) { buf[0]=bytes[calls++]; return buf; } }),6);
  assert.equal(calls,3);
  assert.throws(() => m.rollDie(null));
});
