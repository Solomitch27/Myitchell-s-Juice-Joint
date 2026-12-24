"use strict";
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const site = process.env.SITE_URL || "http://127.0.0.1:4173/";

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const legacyWallet = {
      balance: 12345.67, vaultBalance: 800.25, vipXP: 16000, vipTier: "Gold",
      rakebackAvailable: 44.50, weeklyBoostLastClaim: 1700000000000,
      monthlyBonusLastClaim: 1700000000001, dailyReloadsRemaining: 3,
      dailyReloadResetAt: 1800000000000, tabLoanActive: true, tabLoanOwed: 125.25,
      gamerTag: "Legacy_Player", pinHash: "do-not-copy",
      raffleTickets: 17,
      stats: { totalWagered: 18000, totalWon: 21000, spinsPlayed: 900, biggestMultiplier: 250 }
    };
    const legacyBonuses = [{
      id: "saved-bio", gameId: "bio-hazard-1000", gameTitle: "Bio Hazard 1000",
      betSize: 2, buyCost: 200, bonusType: "FREE_SPINS", spinsAwarded: 15,
      startingMultiplier: 1, preloadedGridMultiplier: 0, status: "QUEUED"
    }];
    const rawWallet = JSON.stringify(legacyWallet), rawBonuses = JSON.stringify(legacyBonuses);
    await page.addInitScript(({ rawWallet, rawBonuses }) => {
      localStorage.setItem("nyx1000_v2", rawWallet);
      localStorage.setItem("nyx_saved_bonuses_v1", rawBonuses);
      localStorage.setItem("jj_demo_balance", "777");
      localStorage.setItem("jj_demo_vault", "22");
    }, { rawWallet, rawBonuses });

    await page.goto(site, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector("#jj-wallet-balance")?.textContent.includes("12,345.67"));
    const migrated = await page.evaluate(() => ({
      balance: localStorage.getItem("jj_demo_balance"),
      vault: localStorage.getItem("jj_demo_vault"),
      xp: localStorage.getItem("jj_demo_vip_xp"),
      legacyWallet: localStorage.getItem("nyx1000_v2"),
      legacyBonuses: localStorage.getItem("nyx_saved_bonuses_v1"),
      marker: localStorage.getItem("jj_legacy_migration_v1"),
      backup: JSON.parse(localStorage.getItem("jj_legacy_import_backup_v1") || "null"),
      snapshot: JSON.parse(localStorage.getItem("jj_demo_legacy_wallet_snapshot_v1") || "null")
    }));
    assert.equal(Number(migrated.balance), 12345.67);
    assert.equal(Number(migrated.vault), 800.25);
    assert.equal(Number(migrated.xp), 16000);
    assert.equal(migrated.legacyWallet, rawWallet, "source wallet must remain byte-for-byte unchanged");
    assert.equal(migrated.legacyBonuses, rawBonuses, "source Bonus Hunt save must remain byte-for-byte unchanged");
    assert.ok(migrated.marker, "migration completion marker must be written");
    assert.equal(migrated.backup.values.jj_demo_balance, "777", "pre-existing demo balance must be backed up");
    assert.equal(migrated.snapshot.pinHash, undefined, "legacy PIN hash must not be copied into the new wallet");

    const ageAccept = page.locator("[data-jj-age-accept]");
    if (await ageAccept.count()) await ageAccept.click();
    await page.waitForSelector(".jj-age-gate", { state: "detached" });

    await page.locator('#jj-header .jj-header-icon[data-section="vip"]').click();
    await page.getByText("GOLD", { exact: true }).first().waitFor();
    const vipText = await page.locator("#jj-main").innerText();
    assert.match(vipText, /16,000 XP saved on this browser/);
    assert.match(vipText, /Saved rakeback: \$44\.50/);
    assert.match(vipText, /Saved raffle tickets: 17/);
    assert.match(vipText, /Legacy spins: 900/);

    await page.locator('#jj-header .jj-header-icon[data-section="bonus-hunt"]').click();
    const promoText = await page.locator("#jj-main").innerText();
    assert.match(promoText, /SAVED BONUS RECORDS/);
    assert.match(promoText, /Bio Hazard 1000/);
    assert.match(promoText, /15 spins/);
    console.log(JSON.stringify({ migratedBalance: migrated.balance, migratedVault: migrated.vault, migratedVipXP: migrated.xp, bonusRecords: legacyBonuses.length, sourceKeysUnchanged: true, backupCreated: true, pinHashCopied: false, errors: [] }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
