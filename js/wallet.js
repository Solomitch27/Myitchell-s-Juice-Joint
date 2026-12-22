
const legacyStorageDetected = (() => { try { return localStorage.getItem("nyx1000_v2") !== null || localStorage.getItem("nyx_saved_bonuses_v1") !== null; } catch { return false; } })();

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
    this.transactions.unshift({
      id: crypto.randomUUID(),
      type,
      amount,
      note,
      date: new Date().toISOString()
    });
    this.transactions = this.transactions.slice(0, 100);
    if (type === "BET" || type === "BONUS BUY") { const wager=Math.abs(Number(amount)||0),after=wageredBefore+wager;jjSessionStats.bets+=wager;jjSessionStats.count+=1;try{localStorage.setItem("jj_demo_total_wagered",String(after));const tickets=Math.floor(after/1000);localStorage.setItem("jj_raffle_ticket_total",String(tickets));}catch(error){console.warn("Lifetime wager or raffle ticket storage unavailable",error);} } else if (type === "WIN") { jjSessionStats.wins += Math.max(0, Number(amount) || 0); }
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

window.JJ_WALLET.notify();
