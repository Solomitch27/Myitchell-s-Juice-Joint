
window.JJ_WALLET = {
  balance: 10000,
  vault: 0,
  transactions: [],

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

  record(type, amount, note) {
    this.transactions.unshift({
      id: crypto.randomUUID(),
      type,
      amount,
      note,
      date: new Date().toISOString()
    });
  },

  notify() {
    window.dispatchEvent(
      new CustomEvent("jj:walletUpdate", {
        detail: {
          balance: this.balance,
          vault: this.vault
        }
      })
    );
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
