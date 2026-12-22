const test = require("node:test");
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

function createWallet(initial = {}) {
  const data = new Map(Object.entries(initial));
  const localStorage = {
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key)
  };
  const session = new Map();
  const sessionStorage = {
    getItem: key => session.get(key) ?? null,
    setItem: (key, value) => session.set(key, String(value))
  };
  const events = [];
  const document = { dispatchEvent: event => events.push(event) };
  class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  const context = {
    window: {}, localStorage, sessionStorage, document, CustomEvent,
    dispatchEvent: event => events.push(event),
    crypto: webcrypto, Date, Math, Number, String, JSON, Object, Array,
    console, setTimeout, clearTimeout
  };
  context.window = context;
  vm.runInNewContext(readFileSync("js/wallet.js", "utf8"), context);
  return { wallet: context.JJ_WALLET, localStorage, events, context };
}

test("legacy wallet and Bonus Hunt saves are detected but left byte-for-byte untouched", () => {
  const walletSave = JSON.stringify({ balance: 12345.67, vault: 800 });
  const huntSave = JSON.stringify([{ gameId: "bio-hazard-1000", bonus: { spins: 8 } }]);
  const { wallet, localStorage } = createWallet({ nyx1000_v2: walletSave, nyx_saved_bonuses_v1: huntSave });
  assert.equal(wallet.legacyStorageDetected, true);
  assert.equal(localStorage.getItem("nyx1000_v2"), walletSave);
  assert.equal(localStorage.getItem("nyx_saved_bonuses_v1"), huntSave);
});
test("Cage reload is one $4,000 claim per rolling 24 hours and preserves stored fields", () => {
  const originalNow = Date.now;
  let now = 2_000_000_000_000;
  Date.now = () => now;
  try {
    const { wallet, localStorage } = createWallet({
      jj_demo_balance: "0",
      jj_cage_daily_reloads: JSON.stringify({ legacyNote: "keep-me", day: "2026-12-22", claims: 0 })
    });
    assert.equal(wallet.getDailyReloadStatus().available, true);
    const first = wallet.claimDailyReload();
    assert.equal(first.credited, 4000);
    assert.equal(wallet.getBalance(), 4000);
    assert.equal(wallet.getDailyReloadStatus().available, false);
    wallet.balance = 0;
    assert.equal(wallet.getDailyReloadStatus().available, false);
    now += 24 * 60 * 60 * 1000;
    assert.equal(wallet.getDailyReloadStatus().available, true);
    const second = wallet.claimDailyReload();
    assert.equal(second.credited, 4000);
    const saved = JSON.parse(localStorage.getItem("jj_cage_daily_reloads"));
    assert.equal(saved.totalClaims, 2);
    assert.equal(saved.legacyNote, "keep-me");
    for (let claim = 3; claim <= 5; claim++) {
      wallet.balance = 0;
      now += 24 * 60 * 60 * 1000;
      assert.equal(wallet.claimDailyReload().credited, 4000);
    }
    assert.equal(wallet.getDailyReloadStatus().progress, 5);
  } finally { Date.now = originalNow; }
});

test("zero-balance Tab requires both Play Balance and Vault to be empty", () => {
  const { wallet } = createWallet({ jj_demo_balance: "0", jj_demo_vault: "1" });
  assert.equal(wallet.getTabStatus().available, false);
  assert.equal(wallet.claimTab(), false);
  wallet.vault = 0;
  assert.equal(wallet.getTabStatus().available, true);
});
test("zero-balance Tab is capped at $2,500 and garnishes 30% of wins", () => {
  const { wallet, localStorage } = createWallet({ jj_demo_balance: "0" });
  assert.equal(wallet.getTabStatus().limit, 2500);
  const tab = wallet.claimTab();
  assert.equal(tab.amount, 2500);
  assert.equal(wallet.getBalance(), 2500);
  wallet.balance = 0;
  const result = wallet.creditWin(100, "test payout");
  assert.equal(result.garnish, 30);
  assert.equal(result.credited, 70);
  assert.equal(result.debtRemaining, 2470);
  assert.equal(wallet.getBalance(), 70);
  assert.equal(Number(localStorage.getItem("jj_tab_debt")), 2470);
});
