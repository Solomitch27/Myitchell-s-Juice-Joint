/* LOCAL TEST WALLET — browser-local development adapter, never production funds */
(()=>{"use strict";
const KEY="jj_wallet_demo_v1";let s;
try{s=JSON.parse(localStorage.getItem(KEY)||"null")}catch(_){}
if(!s||!Number.isFinite(s.balance)||!Number.isFinite(s.vault))s={balance:10000,vault:0,transactions:[]};
if(!Array.isArray(s.transactions))s.transactions=[];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(_){}};
const id=()=>window.crypto?.randomUUID?.()||"tx-"+Date.now();
const w={
getBalance:()=>s.balance,getVault:()=>s.vault,getTransactions:()=>s.transactions.slice(),isConnected:()=>false,
record(type,amount,note){s.transactions.unshift({id:id(),type,amount,note,date:new Date().toISOString()});s.transactions=s.transactions.slice(0,100)},
notify(){save();document.dispatchEvent(new CustomEvent("jj:walletUpdate",{detail:{balance:s.balance,vault:s.vault,mode:"local-demo"}}))},
demoAdd(a){a=Number(a);if(!Number.isFinite(a)||a<=0||a>1000000)return false;s.balance+=a;this.record("TEST CREDIT",a,"Local development credits");this.notify();return true},
placeBet(a){a=Number(a);if(!Number.isFinite(a)||a<=0||a>s.balance)return false;s.balance=Math.round((s.balance-a)*100)/100;this.record("WAGER",-a,"Virtual-credit game wager");window.JJ_HISTORY?.recordWager(a,"Virtual-credit game wager");this.notify();return true},
settle(a,note="Game payout"){a=Number(a);if(!Number.isFinite(a)||a<0||a>100000000)return false;s.balance=Math.round((s.balance+a)*100)/100;this.record("PAYOUT",a,note);window.JJ_HISTORY?.recordWin(a,note);this.notify();return true},
transferToVault(a){a=Number(a);if(!Number.isFinite(a)||a<=0||a>s.balance)return false;s.balance-=a;s.vault+=a;this.record("VAULT IN",a,"Transferred to The Vault");this.notify();return true},
withdrawFromVault(a){a=Number(a);if(!Number.isFinite(a)||a<=0||a>s.vault)return false;s.vault-=a;s.balance+=a;this.record("VAULT OUT",a,"Transferred from The Vault");this.notify();return true},
connect(adapter){if(!adapter||typeof adapter.getWallet!=="function")throw Error("Trusted wallet adapter required");this.adapter=adapter;return adapter.getWallet()}
};
window.JJ_WALLET=w;w.notify();
})();