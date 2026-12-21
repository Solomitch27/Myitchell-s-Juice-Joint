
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

window.JJ_WALLET = {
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

  getSessionStats() {
    const bets = this.transactions.filter(t => t.type === "BET").reduce((n,t) => n + Math.abs(Number(t.amount)||0), 0);
    const wins = this.transactions.filter(t => t.type === "WIN").reduce((n,t) => n + Math.max(0,Number(t.amount)||0), 0);
    return { bets, wins, net: wins - bets, count: this.transactions.filter(t => t.type === "BET").length };
  },

  record(type, amount, note) {
    this.transactions.unshift({
      id: crypto.randomUUID(),
      type,
      amount,
      note,
      date: new Date().toISOString()
    });
    this.transactions = this.transactions.slice(0, 100);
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
    this.record("VAULT IN", amount, "Transferred to Vault");
    this.notify();
    return true;
  },

  withdrawFromVault(amount) {
    amount = Number(amount);

    if (!Number.isFinite(amount) || amount <= 0) return false;
    if (amount > this.vault) return false;

    this.vault -= amount;
    this.balance += amount;
    this.record("VAULT OUT", amount, "Transferred from Vault");
    this.notify();
    return true;
  }
};

window.JJ_WALLET.notify();
