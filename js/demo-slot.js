/* BIO HAZARD 1000 — PLAYABLE LOUNGE PROTOTYPE
   Virtual-credit demo only. Not a certified gambling/RNG product.
*/
(() => {
  "use strict";
  const SYMBOLS = ["☣", "🧪", "🧬", "☢", "🧫", "🧤", "⚗", "🦠"];
  const WEIGHTS = [7, 10, 11, 12, 14, 15, 15, 16];
  const PAY = { "☣": 18, "🧪": 12, "🧬": 10, "☢": 8, "🧫": 6, "🧤": 5, "⚗": 4, "🦠": 3 };
  let bet = 1;
  let busy = false;
  let spins = 0;
  let totalWon = 0;

  function choose() {
    let n = Math.random() * WEIGHTS.reduce((a,b) => a+b, 0);
    for (let i=0;i<SYMBOLS.length;i++) {
      n -= WEIGHTS[i];
      if (n <= 0) return SYMBOLS[i];
    }
    return SYMBOLS[SYMBOLS.length-1];
  }
  function board() {
    return Array.from({length:30}, choose);
  }
  function money(n) {
    return "$" + Number(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  }
  function makeCabinet() {
    if (document.getElementById("jj-demo-cabinet")) return;
    const shell = document.createElement("section");
    shell.id = "jj-demo-cabinet";
    shell.hidden = true;
    shell.innerHTML = `
      <div class="jj-cabinet-backdrop" data-demo-close></div>
      <div class="jj-cabinet-window" role="dialog" aria-modal="true" aria-label="Bio Hazard 1000 demo slot">
        <header class="jj-cabinet-head">
          <div><small>MYITCHELL'S JUICE JOINT PRESENTS</small><h2>BIO HAZARD <em>1000</em></h2><p>CONTAINMENT BREACH // DEMO BUILD</p></div>
          <button class="jj-cabinet-close" type="button" data-demo-close aria-label="Close game">✕</button>
        </header>
        <div class="jj-cabinet-status"><span>VIRTUAL CREDIT DEMO</span><strong id="jj-demo-balance">$10,000.00</strong></div>
        <div class="jj-hazard-frame"><div class="jj-hazard-top"><span>☣ HAZARD REELS ☣</span><span>6 × 5 / 15,625 WAYS CONCEPT</span></div><div id="jj-demo-reels" class="jj-demo-reels" aria-live="polite"></div></div>
        <div class="jj-demo-message" id="jj-demo-message">Containment is stable. Ready when you are.</div>
        <div class="jj-demo-controls">
          <button type="button" id="jj-bet-down">−</button><div class="jj-demo-bet">BET <strong id="jj-demo-bet">$1.00</strong></div><button type="button" id="jj-bet-up">+</button>
          <button type="button" id="jj-demo-spin" class="jj-spin-button">SPIN ☣</button>
        </div>
        <div class="jj-demo-foot"><span>SPINS <b id="jj-demo-spins">0</b></span><span>WON <b id="jj-demo-won">$0.00</b></span><button type="button" id="jj-demo-reset">RESET DEMO CREDITS</button></div>
        <p class="jj-demo-disclaimer">Prototype for testing only. Virtual credits have no cash value. Outcomes are not certified or audited.</p>
      </div>`;
    document.body.appendChild(shell);
    shell.querySelectorAll("[data-demo-close]").forEach(el=>el.addEventListener("click",close));
    shell.querySelector("#jj-bet-down").addEventListener("click",()=>{bet=Math.max(.2,Math.round((bet-.2)*100)/100);sync();});
    shell.querySelector("#jj-bet-up").addEventListener("click",()=>{bet=Math.min(100,Math.round((bet+.2)*100)/100);sync();});
    shell.querySelector("#jj-demo-spin").addEventListener("click",spin);
    shell.querySelector("#jj-demo-reset").addEventListener("click",()=>{
      const w=window.JJ_WALLET; w.balance=10000; w.vault=0; w.record("RESET",10000,"Demo credits reset"); w.notify();
      say("Demo balance reset to $10,000.00."); sync();
    });
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!shell.hidden)close();});
    renderBoard(board());
  }
  function renderBoard(cells) {
    const root=document.getElementById("jj-demo-reels");
    if(!root)return;
    root.innerHTML=cells.map((s,i)=>'<div class="jj-reel-cell '+(s==="☣"?"toxic":"")+'" style="--i:'+i+'">'+s+'</div>').join("");
  }
  function say(message){const el=document.getElementById("jj-demo-message");if(el)el.textContent=message;}
  function sync(){
    const w=window.JJ_WALLET;
    const balance=w? w.getBalance():0;
    const b=document.getElementById("jj-demo-balance"); if(b)b.textContent=money(balance);
    const betEl=document.getElementById("jj-demo-bet");if(betEl)betEl.textContent=money(bet);
    const spinsEl=document.getElementById("jj-demo-spins");if(spinsEl)spinsEl.textContent=spins;
    const wonEl=document.getElementById("jj-demo-won");if(wonEl)wonEl.textContent=money(totalWon);
    const spin=document.getElementById("jj-demo-spin");if(spin)spin.disabled=busy||balance<bet;
  }
  function open(id){
    makeCabinet();
    const root=document.getElementById("jj-demo-cabinet");
    root.hidden=false; document.body.classList.add("jj-game-open");
    sync(); say("Containment is stable. Good luck, operator.");
    window.dispatchEvent(new CustomEvent("jj:launchGame",{detail:{gameId:id}}));
  }
  function close(){const root=document.getElementById("jj-demo-cabinet");if(root)root.hidden=true;document.body.classList.remove("jj-game-open");}
  function spin(){
    if(busy)return;
    const w=window.JJ_WALLET;
    if(!w||w.balance<bet){say("Insufficient demo credits. Reset your demo balance to continue.");return;}
    busy=true; w.balance-=bet; w.record("BET",-bet,"Bio Hazard 1000 demo spin");w.notify();sync();
    const cells=board(); renderBoard(cells);
    const counts={};cells.forEach(s=>counts[s]=(counts[s]||0)+1);
    let win=0;let hits=[];
    Object.keys(counts).forEach(s=>{
      if(counts[s]>=8){const payout=bet*PAY[s]*(counts[s]-7);win+=payout;hits.push(s+" × "+counts[s]);}
    });
    spins++;
    if(win>0){w.balance+=win;totalWon+=win;w.record("WIN",win,"Bio Hazard demo win");say("HAZARD PAYOUT: "+hits.join(" • ")+" — "+money(win));}
    else say("No qualifying scatter clusters. The lab is still hungry.");
    w.notify();busy=false;sync();
  }
  document.addEventListener("jj:launchGame",event=>{
    const id=event.detail?.gameId;
    if(id==="bio-hazard-1000")open(id);
  });
  window.JJ_DEMO_SLOT={open,close,spin};
  console.log("BIO HAZARD DEMO CABINET READY");
})();
