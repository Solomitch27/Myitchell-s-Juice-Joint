
window.JJ_WALLET = (() => {
  let balance = 10000;
  let vault = 0;

  const money = value =>
    "$" + value.toLocaleString("en-US", {
      minimumFractionDigits:2,
      maximumFractionDigits:2
    });

  function render(){
    document.getElementById("balance").textContent =
      money(balance);
    document.getElementById("vaultBalance").textContent =
      money(vault);
  }

  function demoAdd(amount){
    balance += amount;
    render();
  }

  function transferToVault(amount){
    if(amount <= 0 || amount > balance) return false;
    balance -= amount;
    vault += amount;
    render();
    return true;
  }

  function withdrawFromVault(amount){
    if(amount <= 0 || amount > vault) return false;
    vault -= amount;
    balance += amount;
    render();
    return true;
  }

  render();

  return {
    render,
    demoAdd,
    transferToVault,
    withdrawFromVault,
    getBalance:()=>balance,
    getVault:()=>vault
  };
})();
