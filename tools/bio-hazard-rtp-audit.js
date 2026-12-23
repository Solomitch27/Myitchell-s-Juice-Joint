"use strict";
const Engine = require("../js/bio-hazard-engine.js");

const base = Engine.simulate({ spins: 100000, seed: 20261223, bet: 1 });
const bonus100 = Engine.simulateBonusBuy({ features: 10000, seed: 20261224, bet: 1, costMultiplier: 100 });
const bonus250 = Engine.simulateBonusBuy({ features: 10000, seed: 20261225, bet: 1, costMultiplier: 250 });

console.log("BIO HAZARD 1000 SEEDED RTP AUDIT");
console.log(JSON.stringify({ baseGame: base, bonusBuy100x: bonus100, bioBreach250x: bonus250 }, null, 2));
