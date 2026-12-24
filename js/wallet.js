
const LEGACY_WALLET_KEY = "nyx1000_v2";
const LEGACY_BONUS_KEY = "nyx_saved_bonuses_v1";
const LEGACY_MIGRATION_KEY = "jj_legacy_migration_v1";

const legacyMigration = (() => {
  const result = { detected: false, imported: false, walletImported: false, bonusesImported: false, error: null };
  const finiteNonNegative = value => {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
  };
  const has = (object, key) => Object.prototype.hasOwnProperty.call(object || {}, key);
  const vipTierFor = xp => xp >= 50000 ? "Obsidian" : xp >= 30000 ? "Platinum" : xp >= 15000 ? "Gold" : xp >= 5000 ? "Silver" : "Bronze";
  try {
    if (localStorage.getItem(LEGACY_MIGRATION_KEY)) return { ...result, imported: true, alreadyImported: true };
    const rawWallet = localStorage.getItem(LEGACY_WALLET_KEY);
    const rawBonuses = localStorage.getItem(LEGACY_BONUS_KEY);
    result.detected = rawWallet !== null || rawBonuses !== null;
    if (!result.detected) return result;

    const writes = {};
    const backupKeys = [
      "jj_demo_balance", "jj_demo_vault", "jj_demo_total_wagered", "jj_demo_vip_xp",
      "jj_demo_legacy_wallet_snapshot_v1", "jj_demo_legacy_stats_v1", "jj_demo_rakeback_available",
      "jj_demo_weekly_boost_last_claim", "jj_demo_monthly_bonus_last_claim",
      "jj_demo_daily_reloads_remaining", "jj_demo_daily_reload_reset_at",
      "jj_demo_legacy_raffle_tickets", "jj_tab_debt", "jj_demo_tab_loan_active", "jj_local_profile",
      "jj_saved_bonus_records_v1", "jj_bonus_hunt"
    ];
    const backup = {};
    for (const key of backupKeys) backup[key] = localStorage.getItem(key);

    if (rawWallet !== null && rawWallet !== "") {
      let parsed;
      try { parsed = JSON.parse(rawWallet); }
      catch {
        const numeric = finiteNonNegative(rawWallet);
        if (numeric === null) throw new Error("The legacy wallet value is not valid JSON or a numeric balance. The original save was left untouched.");
        parsed = { balance: numeric };
      }
      if (typeof parsed === "number") parsed = { balance: parsed };
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("The legacy wallet must be a wallet object or numeric balance. The original save was left untouched.");

      const clean = { ...parsed };
      delete clean.pinHash;
      const stats = parsed.stats && typeof parsed.stats === "object" && !Array.isArray(parsed.stats) ? { ...parsed.stats } : {};
      const balance = has(parsed, "balance") ? finiteNonNegative(parsed.balance) : null;
      const vault = has(parsed, "vaultBalance") ? finiteNonNegative(parsed.vaultBalance) : null;
      const xp = has(parsed, "vipXP") ? finiteNonNegative(parsed.vipXP) : null;
      const wagered = has(stats, "totalWagered") ? finiteNonNegative(stats.totalWagered) : null;
      if (has(parsed, "balance") && balance === null) throw new Error("Legacy Play Balance is invalid. No legacy values were changed.");
      if (has(parsed, "vaultBalance") && vault === null) throw new Error("Legacy Vault Balance is invalid. No legacy values were changed.");
      if (has(parsed, "vipXP") && xp === null) throw new Error("Legacy VIP XP is invalid. No legacy values were changed.");
      if (has(stats, "totalWagered") && wagered === null) throw new Error("Legacy total wagered is invalid. No legacy values were changed.");

      if (balance !== null) writes.jj_demo_balance = String(Math.round(balance * 100) / 100);
      if (vault !== null) writes.jj_demo_vault = String(Math.round(vault * 100) / 100);
      if (xp !== null) writes.jj_demo_vip_xp = String(xp);
      if (wagered !== null) writes.jj_demo_total_wagered = String(Math.round(wagered * 100) / 100);
      if (has(parsed, "rakebackAvailable")) {
        const amount = finiteNonNegative(parsed.rakebackAvailable);
        if (amount === null) throw new Error("Legacy rakeback balance is invalid. No legacy values were changed.");
        writes.jj_demo_rakeback_available = String(Math.round(amount * 100) / 100);
      }
      if (has(parsed, "weeklyBoostLastClaim")) writes.jj_demo_weekly_boost_last_claim = String(finiteNonNegative(parsed.weeklyBoostLastClaim) ?? 0);
      if (has(parsed, "monthlyBonusLastClaim")) writes.jj_demo_monthly_bonus_last_claim = String(finiteNonNegative(parsed.monthlyBonusLastClaim) ?? 0);
      if (has(parsed, "dailyReloadsRemaining")) writes.jj_demo_daily_reloads_remaining = String(Math.max(0, Math.floor(finiteNonNegative(parsed.dailyReloadsRemaining) ?? 0)));
      if (has(parsed, "dailyReloadResetAt")) writes.jj_demo_daily_reload_reset_at = String(finiteNonNegative(parsed.dailyReloadResetAt) ?? 0);
      if (has(parsed, "raffleTickets")) writes.jj_demo_legacy_raffle_tickets = String(Math.max(0, Math.floor(finiteNonNegative(parsed.raffleTickets) ?? 0)));
      if (has(parsed, "tabLoanOwed")) {
        const owed = finiteNonNegative(parsed.tabLoanOwed);
        if (owed === null) throw new Error("Legacy Tab debt is invalid. No legacy values were changed.");
        writes.jj_tab_debt = String(Math.round(owed * 100) / 100);
      }
      if (has(parsed, "tabLoanActive")) writes.jj_demo_tab_loan_active = parsed.tabLoanActive ? "1" : "0";
      writes.jj_demo_legacy_wallet_snapshot_v1 = JSON.stringify(clean);
      writes.jj_demo_legacy_stats_v1 = JSON.stringify(stats);
      if (typeof parsed.gamerTag === "string" && /^[A-Za-z0-9_]{3,20}$/.test(parsed.gamerTag) && !localStorage.getItem("jj_local_profile")) {
        writes.jj_local_profile = JSON.stringify({ username: parsed.gamerTag, importedFromLegacy: true });
      }
      result.walletImported = true;
      result.vipTier = xp === null ? null : vipTierFor(xp);
    }

    if (rawBonuses !== null && rawBonuses !== "") {
      let parsedBonuses;
      try { parsedBonuses = JSON.parse(rawBonuses); }
      catch { throw new Error("The saved Bonus Hunt file is not valid JSON. Its original value was preserved."); }
      if (!Array.isArray(parsedBonuses)) throw new Error("The saved Bonus Hunt data is not an array. Its original value was preserved.");
      const bonuses = parsedBonuses.map((entry, index) => {
        const b = entry && typeof entry === "object" && !Array.isArray(entry) ? entry : {};
        const betValue = finiteNonNegative(b.betSize);
        const bet = betValue && betValue > 0 ? betValue : 1;
        const buyValue = finiteNonNegative(b.buyCost);
        const spinsValue = finiteNonNegative(b.spinsAwarded);
        const multiplierValue = finiteNonNegative(b.startingMultiplier);
        const savedValue = finiteNonNegative(b.savedAt);
        return {
          ...b,
          id: typeof b.id === "string" && b.id ? b.id : "legacy_bonus_" + index,
          gameId: typeof b.gameId === "string" && b.gameId ? b.gameId : "unknown",
          gameTitle: typeof b.gameTitle === "string" && b.gameTitle ? b.gameTitle : "Unknown Slot",
          betSize: bet,
          buyCost: buyValue && buyValue > 0 ? buyValue : bet * 100,
          bonusType: typeof b.bonusType === "string" && b.bonusType ? b.bonusType : "FREE_SPINS",
          spinsAwarded: spinsValue && spinsValue > 0 ? Math.floor(spinsValue) : 10,
          startingMultiplier: multiplierValue && multiplierValue > 0 ? multiplierValue : 1,
          preloadedGridMultiplier: finiteNonNegative(b.preloadedGridMultiplier) ?? 0,
          savedAt: savedValue && savedValue > 0 ? savedValue : Date.now(),
          status: typeof b.status === "string" && b.status ? b.status : "QUEUED"
        };
      });
      writes.jj_saved_bonus_records_v1 = JSON.stringify(bonuses);
      let queue = [];
      try {
        const existing = JSON.parse(localStorage.getItem("jj_bonus_hunt") || "[]");
        if (Array.isArray(existing)) queue = existing.filter(id => typeof id === "string");
      } catch {}
      for (const bonus of bonuses) if (bonus.gameId !== "unknown" && !queue.includes(bonus.gameId)) queue.push(bonus.gameId);
      writes.jj_bonus_hunt = JSON.stringify(queue);
      result.bonusesImported = true;
      result.bonusCount = bonuses.length;
    }

    localStorage.setItem("jj_legacy_import_backup_v1", JSON.stringify({ version: 1, createdAt: Date.now(), values: backup }));
    for (const [key, value] of Object.entries(writes)) localStorage.setItem(key, value);
    const marker = { version: 1, completedAt: Date.now(), walletImported: result.walletImported, bonusesImported: result.bonusesImported, bonusCount: result.bonusCount || 0 };
    localStorage.setItem(LEGACY_MIGRATION_KEY, JSON.stringify(marker));
    result.imported = true;
  } catch (error) {
    result.walletImported = false;
    result.bonusesImported = false;
    result.imported = false;
    result.error = error && error.message ? error.message : "Legacy migration could not be completed.";
  }
  return result;
})();

const legacyStorageDetected = legacyMigration.detected && !legacyMigration.imported;

const readDemoAmount = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  } catch (error) {
    return fallback;
  }
};

const jjSessionStats = (() => { const empty = { id: crypto.randomUUID().slice(0,8).toUpperCase(), startedAt: new Date().toISOString(), bets: 0, wins: 0, count: 0 }; try { const saved = JSON.parse(sessionStorage.getItem('jj_demo_session_stats') || 'null'); if (saved && Number.isFinite(saved.bets) && Number.isFinite(saved.wins) && Number.isFinite(saved.count)) return { ...empty, ...saved }; } catch (error) {} return empty; })();

window.JJ_WALLET = {
  legacyStorageDetected,
  balance: readDemoAmount("jj_demo_balance", 10000),
  vault: readDemoAmount("jj_demo_vault", 0),
  transactions: (() => { try { return JSON.parse(localStorage.getItem("jj_demo_transactions") || "[]").slice(0,100); } catch { return []; } })(),

  format(amount) {
    return Number(amount).toLocaleString("en-US", {
      style: "currency",
      currency: "USD"
    });
  },

  getBalance() {
    return this.balance;
  },

  getVault() {
    return this.vault;
  },

  getVipXP() {
    const saved = readDemoAmount("jj_demo_vip_xp", -1);
    return saved >= 0 ? saved : this.getTotalWagered();
  },

  getVipTier() {
    const xp = this.getVipXP();
    return xp >= 50000 ? "Obsidian" : xp >= 30000 ? "Platinum" : xp >= 15000 ? "Gold" : xp >= 5000 ? "Silver" : "Bronze";
  },

  getLegacyWalletSnapshot() {
    try { return JSON.parse(localStorage.getItem("jj_demo_legacy_wallet_snapshot_v1") || "null"); } catch { return null; }
  },

  getLegacyBonusRecords() {
    try { const records = JSON.parse(localStorage.getItem("jj_saved_bonus_records_v1") || "[]"); return Array.isArray(records) ? records.slice() : []; } catch { return []; }
  },

  getLegacyMigrationStatus() {
    return { ...legacyMigration };
  },

  getTransactions() {
    return [...this.transactions];
  },

  getDailyReloadStatus() {
    const now = Date.now();
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("jj_cage_daily_reloads") || "{}"); } catch (error) {}
    const lastClaim = Number(saved.claimedAt) || (saved.day && Number(saved.claims) > 0 ? new Date(saved.day + "T00:00:00").getTime() : 0);
    const availableAt = lastClaim > 0 ? lastClaim + 24 * 60 * 60 * 1000 : 0;
    const available = this.balance === 0 && (!lastClaim || now >= availableAt);
    const totalClaims = Math.max(0, Number(saved.totalClaims) || 0);
    const claims = lastClaim && now < availableAt ? 1 : 0;
    return { claims, remaining: available ? 1 : 0, amount: 4000, available, totalClaims, progress: totalClaims ? ((totalClaims - 1) % 5) + 1 : 0, nextClaimAt: availableAt };
  },

  claimDailyReload() {
    const status = this.getDailyReloadStatus();
    if (this.balance !== 0 || !status.available) return false;
    const now = Date.now();
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("jj_cage_daily_reloads") || "{}"); } catch (error) {}
    const next = { ...saved, claimedAt: now, totalClaims: Math.max(0, Number(saved.totalClaims) || 0) + 1 };
    try { localStorage.setItem("jj_cage_daily_reloads", JSON.stringify(next)); } catch (error) { return false; }
    this.balance += status.amount;
    this.record("PROMO", status.amount, "The Cage 24-hour zero-balance reload");
    this.notify();
    return { ...this.getDailyReloadStatus(), credited: status.amount };
  },

  getVaultUnlockAt() { try { return Math.max(0, Number(localStorage.getItem("jj_hotbox_unlock_at") || 0)); } catch { return 0; } },

  getTabStatus() {
    let debt=0;try{debt=Math.max(0,Number(localStorage.getItem("jj_tab_debt")||0));}catch{}
    return { debt, limit:2500, available:this.balance===0&&this.vault===0&&debt===0, garnishRate:0.30 };
  },

  claimTab() {
    const status=this.getTabStatus();
    if(this.balance!==0||this.vault!==0||status.debt>0)return false;
    const amount=status.limit;
    try{localStorage.setItem("jj_tab_debt",String(amount));}catch{return false;}
    this.balance+=amount;this.record("TAB ADVANCE",amount,"Zero-balance emergency play-credit tab");this.notify();
    return {amount,debt:amount};
  },

  creditWin(amount,note) {
    amount=Number(amount);if(!Number.isFinite(amount)||amount<=0)return false;
    const debt=this.getTabStatus().debt,garnish=Math.min(debt,Math.round(amount*0.30*100)/100),net=amount-garnish;
    this.balance+=net;this.record("WIN",amount,note||"Game payout");
    if(garnish>0){const remaining=Math.max(0,Math.round((debt-garnish)*100)/100);try{localStorage.setItem("jj_tab_debt",String(remaining));}catch{}this.record("TAB GARNISH",-garnish,"30% of win applied to outstanding Tab");}
    this.notify();return {gross:amount,garnish,credited:net,debtRemaining:this.getTabStatus().debt};
  },

  getReplays() { try { const rows = JSON.parse(localStorage.getItem("jj_demo_big_win_replays") || "[]"); return Array.isArray(rows) ? rows.slice(0,30) : []; } catch { return []; } },

  recordReplay(replay) {
    if (!replay || !replay.gameId || !Array.isArray(replay.finalBoard)) return false;
    const item = { ...replay, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    const rows = [item, ...this.getReplays()].slice(0,30);
    try { localStorage.setItem("jj_demo_big_win_replays", JSON.stringify(rows)); } catch (error) { console.warn("Big win replay storage unavailable", error); return false; }
    document.dispatchEvent(new CustomEvent("jj:replayUpdate", { detail: { replay: item } }));
    return item;
  },

  getTotalWagered() { const saved = readDemoAmount("jj_demo_total_wagered", -1); return saved >= 0 ? saved : this.transactions.filter(t => t.type === "BET" || t.type === "BONUS BUY").reduce((sum,t) => sum + Math.abs(Number(t.amount) || 0), 0); },

  getSessionStats() { return { id: jjSessionStats.id, startedAt: jjSessionStats.startedAt, bets: jjSessionStats.bets, wins: jjSessionStats.wins, net: jjSessionStats.wins - jjSessionStats.bets, count: jjSessionStats.count }; },

  resetSession() {
    jjSessionStats.id = crypto.randomUUID().slice(0, 8).toUpperCase();
    jjSessionStats.startedAt = new Date().toISOString();
    jjSessionStats.bets = 0;
    jjSessionStats.wins = 0;
    jjSessionStats.count = 0;
    try { sessionStorage.setItem("jj_demo_session_stats", JSON.stringify(jjSessionStats)); } catch (error) { console.warn("Session reset could not be persisted", error); }
    this.notify();
    return true;
  },

  record(type, amount, note) {
    const wageredBefore = this.getTotalWagered();
    const vipXPBefore = this.getVipXP();
    this.transactions.unshift({
      id: crypto.randomUUID(),
      type,
      amount,
      note,
      date: new Date().toISOString()
    });
    this.transactions = this.transactions.slice(0, 100);
    if (type === "BET" || type === "BONUS BUY") { const wager=Math.abs(Number(amount)||0),after=wageredBefore+wager;jjSessionStats.bets+=wager;jjSessionStats.count+=1;try{localStorage.setItem("jj_demo_total_wagered",String(after));localStorage.setItem("jj_demo_vip_xp",String(vipXPBefore+wager));const tickets=Math.floor(after/1000);localStorage.setItem("jj_raffle_ticket_total",String(tickets));}catch(error){console.warn("Lifetime wager or VIP progress storage unavailable",error);} } else if (type === "WIN") { jjSessionStats.wins += Math.max(0, Number(amount) || 0); }
    try { sessionStorage.setItem("jj_demo_session_stats", JSON.stringify(jjSessionStats)); } catch (error) { console.warn("Session stats unavailable", error); }
    try { localStorage.setItem("jj_demo_transactions", JSON.stringify(this.transactions)); } catch (error) { console.warn("Transaction history unavailable", error); }
  },

  notify() {
    try {
      localStorage.setItem("jj_demo_balance", String(this.balance));
      localStorage.setItem("jj_demo_vault", String(this.vault));
    } catch (error) {
      console.warn("Wallet persistence unavailable", error);
    }
    const detail = { balance: this.balance, vault: this.vault };
    document.dispatchEvent(new CustomEvent("jj:walletUpdate", { detail }));
    window.dispatchEvent(new CustomEvent("jj:walletUpdate", { detail }));
  },

  demoAdd(amount) {
    amount = Number(amount);

    if (!Number.isFinite(amount) || amount <= 0) return false;

    this.balance += amount;
    this.record("PROMO", amount, "Demo promotional credits");
    this.notify();
    return true;
  },

  transferToVault(amount) {
    amount = Number(amount);

    if (!Number.isFinite(amount) || amount <= 0) return false;
    if (amount > this.balance) return false;

    this.balance -= amount;
    this.vault += amount;
    try{localStorage.setItem("jj_hotbox_unlock_at",String(Date.now()+5*60*1000));}catch(error){}
    this.record("VAULT IN", amount, "Hotbox Vault deposit · 5-minute Tilt Check lock");
    this.notify();
    return true;
  },

  withdrawFromVault(amount) {
    amount = Number(amount);

    if (!Number.isFinite(amount) || amount <= 0) return false;
    if (amount > this.vault) return false;
    if(this.getVaultUnlockAt()>Date.now())return false;

    this.vault -= amount;
    this.balance += amount;
    this.record("VAULT OUT", amount, "Transferred from Vault");
    this.notify();
    return true;
  }
};

window.NyxStorage = {
  migrate: () => window.JJ_WALLET.getLegacyMigrationStatus(),
  getWallet() {
    const w = window.JJ_WALLET, saved = w.getLegacyWalletSnapshot() || {};
    const stats = saved.stats && typeof saved.stats === "object" ? saved.stats : {};
    const amount = key => {
      const value = Number(localStorage.getItem(key));
      return Number.isFinite(value) && value >= 0 ? value : 0;
    };
    return {
      ...saved,
      balance: w.getBalance(),
      vaultBalance: w.getVault(),
      vipXP: w.getVipXP(),
      vipTier: w.getVipTier(),
      rakebackAvailable: amount("jj_demo_rakeback_available"),
      weeklyBoostLastClaim: amount("jj_demo_weekly_boost_last_claim"),
      monthlyBonusLastClaim: amount("jj_demo_monthly_bonus_last_claim"),
      dailyReloadsRemaining: amount("jj_demo_daily_reloads_remaining"),
      dailyReloadResetAt: amount("jj_demo_daily_reload_reset_at"),
      tabLoanActive: localStorage.getItem("jj_demo_tab_loan_active") === "1" || amount("jj_tab_debt") > 0,
      tabLoanOwed: amount("jj_tab_debt"),
      raffleTickets: amount("jj_demo_legacy_raffle_tickets"),
      stats: { ...stats, totalWagered: w.getTotalWagered() }
    };
  },
  saveWallet(nextWallet) {
    if (!nextWallet || typeof nextWallet !== "object" || Array.isArray(nextWallet)) throw new TypeError("A wallet object is required.");
    const current = this.getWallet(), next = { ...current, ...nextWallet, stats: { ...(current.stats || {}), ...(nextWallet.stats || {}) } };
    delete next.pinHash;
    const numericFields = [
      ["balance", "jj_demo_balance"], ["vaultBalance", "jj_demo_vault"],
      ["vipXP", "jj_demo_vip_xp"], ["rakebackAvailable", "jj_demo_rakeback_available"],
      ["weeklyBoostLastClaim", "jj_demo_weekly_boost_last_claim"],
      ["monthlyBonusLastClaim", "jj_demo_monthly_bonus_last_claim"],
      ["dailyReloadsRemaining", "jj_demo_daily_reloads_remaining"],
      ["dailyReloadResetAt", "jj_demo_daily_reload_reset_at"],
      ["raffleTickets", "jj_demo_legacy_raffle_tickets"], ["tabLoanOwed", "jj_tab_debt"]
    ];
    const writes = [];
    for (const [field, key] of numericFields) {
      if (!Object.prototype.hasOwnProperty.call(nextWallet, field)) continue;
      const value = Number(nextWallet[field]);
      if (!Number.isFinite(value) || value < 0) throw new TypeError("Invalid wallet value: " + field);
      writes.push([key, String(field === "balance" || field === "vaultBalance" || field === "rakebackAvailable" || field === "tabLoanOwed" ? Math.round(value * 100) / 100 : value)]);
    }
    if (nextWallet.stats && typeof nextWallet.stats === "object" && Object.prototype.hasOwnProperty.call(nextWallet.stats, "totalWagered")) {
      const value = Number(nextWallet.stats.totalWagered);
      if (!Number.isFinite(value) || value < 0) throw new TypeError("Invalid wallet value: stats.totalWagered");
      writes.push(["jj_demo_total_wagered", String(Math.round(value * 100) / 100)]);
    }
    if (Object.prototype.hasOwnProperty.call(nextWallet, "tabLoanActive")) writes.push(["jj_demo_tab_loan_active", nextWallet.tabLoanActive ? "1" : "0"]);
    next.vipTier = next.vipXP >= 50000 ? "Obsidian" : next.vipXP >= 30000 ? "Platinum" : next.vipXP >= 15000 ? "Gold" : next.vipXP >= 5000 ? "Silver" : "Bronze";
    next.updatedAt = Date.now();
    writes.push(["jj_demo_legacy_wallet_snapshot_v1", JSON.stringify(next)]);
    for (const [key, value] of writes) localStorage.setItem(key, value);
    const w = window.JJ_WALLET;
    w.balance = Number(next.balance);
    w.vault = Number(next.vaultBalance);
    w.notify();
    return this.getWallet();
  },
  getBonuses() {
    return window.JJ_WALLET.getLegacyBonusRecords();
  },
  saveBonuses(nextBonuses) {
    if (!Array.isArray(nextBonuses)) throw new TypeError("Bonus Hunt records must be an array.");
    const clean = nextBonuses.map((entry, index) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new TypeError("Invalid Bonus Hunt record at index " + index);
      return { ...entry };
    });
    localStorage.setItem("jj_saved_bonus_records_v1", JSON.stringify(clean));
    const queue = (() => { try { const value = JSON.parse(localStorage.getItem("jj_bonus_hunt") || "[]"); return Array.isArray(value) ? value.filter(id => typeof id === "string") : []; } catch { return []; } })();
    for (const bonus of clean) if (typeof bonus.gameId === "string" && bonus.gameId !== "unknown" && !queue.includes(bonus.gameId)) queue.push(bonus.gameId);
    localStorage.setItem("jj_bonus_hunt", JSON.stringify(queue));
    document.dispatchEvent(new CustomEvent("jj:bonusHuntUpdate", { detail: { migrated: true, count: clean.length } }));
    return clean;
  }
};

window.JJ_WALLET.notify();
