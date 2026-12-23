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
  return { wallet: context.JJ_WALLET, localStorage, events, context, snapshot: () => Object.fromEntries(data) };
}

test("legacy wallet and Bonus Hunt migrate once without changing either source save", () => {
  const walletSave = JSON.stringify({
    balance: 12345.67, vaultBalance: 800.25, vipXP: 16000, vipTier: "Gold",
    rakebackAvailable: 44.50, weeklyBoostLastClaim: 1700000000000,
    monthlyBonusLastClaim: 1700000000001, dailyReloadsRemaining: 3,
    dailyReloadResetAt: 1800000000000, tabLoanActive: true, tabLoanOwed: 125.25,
    gamerTag: "Legacy_Player", pinHash: "must-not-be-copied",
    raffleTickets: 17,
    stats: { totalWagered: 18000, totalWon: 21000, spinsPlayed: 900, biggestMultiplier: 250 }
  });
  const huntSave = JSON.stringify([
    { id: "saved-1", gameId: "bio-hazard-1000", gameTitle: "Bio Hazard 1000", betSize: 2, buyCost: 200, spinsAwarded: 15, status: "QUEUED" },
    { gameId: "couch-lock", gameTitle: "Couch Lock", betSize: 5 }
  ]);
  const { wallet, localStorage, context } = createWallet({
    nyx1000_v2: walletSave,
    nyx_saved_bonuses_v1: huntSave,
    jj_demo_balance: "999",
    jj_demo_vault: "12",
    jj_bonus_hunt: JSON.stringify(["solos-stash"])
  });
  assert.equal(wallet.legacyStorageDetected, false);
  assert.equal(wallet.getLegacyMigrationStatus().imported, true);
  assert.equal(wallet.getBalance(), 12345.67);
  assert.equal(wallet.getVault(), 800.25);
  assert.equal(wallet.getVipXP(), 16000);
  assert.equal(wallet.getVipTier(), "Gold");
  wallet.record("BET", 5, "migration XP regression");
  assert.equal(wallet.getVipXP(), 16005);
  assert.equal(Number(localStorage.getItem("jj_demo_total_wagered")), 18005);
  assert.equal(Number(localStorage.getItem("jj_demo_rakeback_available")), 44.5);
  assert.equal(Number(localStorage.getItem("jj_demo_daily_reloads_remaining")), 3);
  assert.equal(Number(localStorage.getItem("jj_tab_debt")), 125.25);
  assert.equal(localStorage.getItem("jj_demo_tab_loan_active"), "1");
  assert.equal(Number(localStorage.getItem("jj_demo_legacy_raffle_tickets")), 17);
  assert.deepEqual(JSON.parse(localStorage.getItem("jj_bonus_hunt")), ["solos-stash", "bio-hazard-1000", "couch-lock"]);
  assert.equal(wallet.getLegacyBonusRecords().length, 2);
  assert.equal(wallet.getLegacyBonusRecords()[0].buyCost, 200);
  assert.equal(wallet.getLegacyWalletSnapshot().pinHash, undefined);
  assert.equal(JSON.parse(localStorage.getItem("jj_local_profile")).username, "Legacy_Player");
  assert.equal(localStorage.getItem("nyx1000_v2"), walletSave);
  assert.equal(localStorage.getItem("nyx_saved_bonuses_v1"), huntSave);
  const backup = JSON.parse(localStorage.getItem("jj_legacy_import_backup_v1"));
  assert.equal(backup.values.jj_demo_balance, "999");
  assert.equal(backup.values.jj_demo_vault, "12");
  const storageApi = context.NyxStorage;
  assert.equal(storageApi.getWallet().balance, 12345.67);
  const saved = storageApi.saveWallet({ ...storageApi.getWallet(), balance: 13000, vaultBalance: 900 });
  assert.equal(saved.balance, 13000);
  assert.equal(wallet.getBalance(), 13000);
  assert.equal(wallet.getVault(), 900);
  const savedBonuses = storageApi.saveBonuses([{ gameId: "bio-hazard-1000", gameTitle: "Bio Hazard 1000", betSize: 2 }]);
  assert.equal(savedBonuses.length, 1);
  assert.equal(storageApi.getBonuses()[0].gameTitle, "Bio Hazard 1000");
  assert.equal(localStorage.getItem("nyx1000_v2"), walletSave);
  assert.equal(localStorage.getItem("nyx_saved_bonuses_v1"), huntSave);
});

test("legacy migration is idempotent and never reimports over later wallet changes", () => {
  const walletSave = JSON.stringify({ balance: 5000, vaultBalance: 100, vipXP: 5000, stats: { totalWagered: 5000 } });
  const { wallet, localStorage, snapshot } = createWallet({ nyx1000_v2: walletSave });
  wallet.balance = 321;
  wallet.notify();
  const secondLoad = createWallet(snapshot());
  assert.equal(secondLoad.wallet.getBalance(), 321);
  assert.equal(localStorage.getItem("nyx1000_v2"), walletSave);
  assert.ok(localStorage.getItem("jj_legacy_migration_v1"));
});

test("invalid legacy Bonus Hunt data is preserved and does not partially migrate the wallet", () => {
  const walletSave = JSON.stringify({ balance: 1234, vaultBalance: 50 });
  const { wallet, localStorage } = createWallet({ nyx1000_v2: walletSave, nyx_saved_bonuses_v1: "{broken" });
  assert.equal(wallet.legacyStorageDetected, true);
  assert.equal(wallet.getBalance(), 10000);
  assert.equal(localStorage.getItem("nyx1000_v2"), walletSave);
  assert.equal(localStorage.getItem("nyx_saved_bonuses_v1"), "{broken");
  assert.equal(localStorage.getItem("jj_legacy_import_backup_v1"), null);
  assert.equal(localStorage.getItem("jj_legacy_migration_v1"), null);
  assert.match(wallet.getLegacyMigrationStatus().error, /not valid JSON/);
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
