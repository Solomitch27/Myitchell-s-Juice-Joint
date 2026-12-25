/* Two independent fair dice. Amounts are integer cents throughout. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.JJ_DICE_MATH = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const MAX_TICKET = 50000;
  const markets = [
    { id: "low", label: "Low · 2–6", ways: 15 },
    { id: "high", label: "High · 8–12", ways: 15 },
    ...Array.from({ length: 11 }, (_, i) => ({
      id: "exact-" + (i + 2), label: i === 10 ? "Exact 12 · Double 6" : "Exact " + (i + 2),
      ways: 6 - Math.abs(7 - (i + 2))
    })),
    { id: "double", label: "Any double", ways: 6 }
  ];
  const byId = new Map(markets.map(m => [m.id, Object.freeze(m)]));
  function validStake(cents) { return Number.isSafeInteger(cents) && cents >= 100 && cents <= MAX_TICKET; }
  function wins(id, a, b) {
    if (!byId.has(id) || ![a, b].every(v => Number.isInteger(v) && v >= 1 && v <= 6)) return false;
    const total = a + b;
    return id === "low" ? total <= 6 : id === "high" ? total >= 8 :
      id === "double" ? a === b : total === Number(id.slice(6));
  }
  function payout(id, cents, a, b) {
    if (!validStake(cents) || !byId.has(id)) throw new RangeError("Invalid wager");
    return wins(id, a, b) ? Math.round(cents * 97 * 36 / (100 * byId.get(id).ways)) : 0;
  }
  function ticketTotal(ticket) {
    if (!Array.isArray(ticket) || ticket.length > markets.length) throw new RangeError("Invalid ticket");
    const seen = new Set();
    let total = 0;
    for (const item of ticket) {
      if (!item || !byId.has(item.id) || seen.has(item.id) || !validStake(item.cents)) throw new RangeError("Invalid wager");
      seen.add(item.id); total += item.cents;
    }
    if (total > MAX_TICKET) throw new RangeError("Ticket exceeds table limit");
    return total;
  }
  function settle(ticket, a, b) {
    ticketTotal(ticket);
    if (![a, b].every(v => Number.isInteger(v) && v >= 1 && v <= 6)) throw new RangeError("Invalid dice");
    return ticket.reduce((sum, item) => sum + payout(item.id, item.cents, a, b), 0);
  }
  function rollDie(cryptoSource) {
    if (!cryptoSource || typeof cryptoSource.getRandomValues !== "function") throw new Error("Secure randomness is unavailable.");
    const byte = new Uint8Array(1);
    do { cryptoSource.getRandomValues(byte); } while (byte[0] >= 252);
    return byte[0] % 6 + 1;
  }
  return Object.freeze({ markets: Object.freeze(markets), MAX_TICKET, validStake, wins, payout, ticketTotal, settle, rollDie });
});
