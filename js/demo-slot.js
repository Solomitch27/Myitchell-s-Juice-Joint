/* BIO HAZARD 1000 — VECTOR REEL CABINET
   Mobile-light renderer. Virtual-credit prototype only.
*/
(() => {
  "use strict";
  const SYMBOLS=["hazard","flask","dna","barrel","mask","injector","orb","bio"];
  const WEIGHTS=[8,12,13,14,14,14,13,12];
  const PAY={hazard:18,flask:12,dna:10,barrel:8,mask:6,injector:5,orb:4,bio:3};
  let bet=1,busy=false,spins=0,totalWon=0,ante=false,turbo=false,autoLeft=0,autoTimer=null;
  const BETS=[.2,.4,.6,1,2,5,10,20,25,50,100,250,500,1000,2500,5000,10000,15000,20000,25000];
  const $=id=>document.getElementById(id);
  const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  function choose(){let n=Math.random()*WEIGHTS.reduce((a,b)=>a+b,0);for(let i=0;i<SYMBOLS.length;i++){n-=WEIGHTS[i];if(n<=0)return SYMBOLS[i];}return SYMBOLS[0];}
  function board(){return Array.from({length:30},choose);}
  function makeCabinet(){
    if($("jj-demo-cabinet"))return;
    const shell=document.createElement("section");shell.id="jj-demo-cabinet";shell.hidden=true;
    shell.innerHTML='<div class="jj-cabinet-backdrop" data-demo-close></div><div class="jj-cabinet-window" role="dialog" aria-modal="true" aria-label="Bio Hazard 1000 demo slot"><header class="jj-cabinet-head"><div><small>MYITCHELL’S JUICE JOINT PRESENTS</small><h2>BIO HAZARD <em>1000</em></h2><p>CONTAINMENT BREACH // DEMO BUILD</p></div><button class="jj-cabinet-close" type="button" data-demo-close aria-label="Close game">✕</button></header><div class="jj-cabinet-status"><span>VIRTUAL CREDIT DEMO</span><strong id="jj-demo-balance">$10,000.00</strong></div><div class="jj-hazard-frame"><div class="jj-hazard-top"><span>HAZARD REELS</span><span>6 × 5 / 15,625 WAYS CONCEPT</span></div><div id="jj-demo-reels" class="jj-demo-reels" aria-live="polite"></div></div><div class="jj-demo-message" id="jj-demo-message">Containment is stable. Ready when you are.</div><div class="jj-demo-controls"><button type="button" id="jj-bet-down" class="jj-bet-adjust" aria-label="Decrease bet">−</button><div class="jj-demo-bet">BET <strong id="jj-demo-bet">$1.00</strong></div><button type="button" id="jj-bet-up" class="jj-bet-adjust" aria-label="Increase bet">+</button><button type="button" id="jj-demo-ante" aria-pressed="false">ANTE OFF</button><button type="button" id="jj-demo-turbo" aria-pressed="false">TURBO OFF</button><button type="button" id="jj-demo-spin" class="jj-spin-button">SPIN</button><button type="button" id="jj-demo-auto-stop">STOP AUTO</button></div><div class="jj-auto-row"><span>AUTO SPINS</span><button data-bh-auto="10">10</button><button data-bh-auto="25">25</button><button data-bh-auto="50">50</button><button data-bh-auto="75">75</button><button data-bh-auto="100">100</button><button data-bh-auto="Infinity">∞</button></div><div class="jj-demo-foot"><span>SPINS <b id="jj-demo-spins">0</b></span><span>WON <b id="jj-demo-won">$0.00</b></span><button type="button" id="jj-demo-reset">RESET DEMO CREDITS</button></div><p class="jj-demo-disclaimer">Virtual-credit prototype only. No cash value. Outcomes are not certified or audited.</p></div>';
    document.body.appendChild(shell);
    shell.querySelectorAll("[data-demo-close]").forEach(el=>el.addEventListener("click",close));
    $("jj-bet-down").onclick=()=>{const i=BETS.indexOf(bet);bet=BETS[Math.max(0,(i<0?0:i)-1)];sync();};
    $("jj-bet-up").onclick=()=>{const i=BETS.indexOf(bet);bet=BETS[Math.min(BETS.length-1,(i<0?0:i)+1)];sync();};
    $("jj-demo-ante").onclick=e=>{ante=!ante;e.currentTarget.textContent=ante?"ANTE ON":"ANTE OFF";e.currentTarget.setAttribute("aria-pressed",String(ante));sync();};
    $("jj-demo-turbo").onclick=e=>{turbo=!turbo;e.currentTarget.textContent=turbo?"TURBO ON":"TURBO OFF";e.currentTarget.setAttribute("aria-pressed",String(turbo));};
    shell.querySelectorAll("[data-bh-auto]").forEach(b=>b.onclick=()=>startAuto(b.dataset.bhAuto==="Infinity"?Infinity:Number(b.dataset.bhAuto)));
    $("jj-demo-auto-stop").onclick=stopAuto;
    $("jj-demo-spin").onclick=spin;
    $("jj-demo-reset").onclick=()=>{const w=window.JJ_WALLET;if(!w)return;w.balance=10000;w.vault=0;w.record("RESET",10000,"Bio Hazard demo reset");w.notify();say("Demo credits reset to $10,000.00.");sync();};
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!shell.hidden)close();});
    renderBoard(board());
  }
  function renderBoard(cells,hits=[]){
    const root=$("jj-demo-reels");if(!root)return;
    root.style.setProperty("--cols",6);
    root.innerHTML=cells.map((id,i)=>'<div class="jj-reel-cell'+(hits.includes(i)?" hit":"")+'"><svg viewBox="0 0 100 100" role="img" aria-label="'+id+'"><use href="assets/symbols/bio-hazard.svg#'+id+'"></use></svg></div>').join("");
  }
  function say(s){const el=$("jj-demo-message");if(el)el.textContent=s;}
  function sync(){const w=window.JJ_WALLET,balance=w?w.getBalance():0,wager=bet*(ante?1.25:1);if($("jj-demo-balance"))$("jj-demo-balance").textContent=money(balance);if($("jj-demo-bet"))$("jj-demo-bet").textContent=money(bet)+(ante?" + ANTE":"");if($("jj-demo-spins"))$("jj-demo-spins").textContent=spins;if($("jj-demo-won"))$("jj-demo-won").textContent=money(totalWon);if($("jj-demo-spin"))$("jj-demo-spin").disabled=busy||balance<wager;}
  function stopAuto(){autoLeft=0;if(autoTimer)clearTimeout(autoTimer);autoTimer=null;}
  function startAuto(n){stopAuto();autoLeft=n;say(n===Infinity?"INFINITE AUTO SPIN RUNNING":"AUTO SPIN: "+n+" ROUNDS");autoNext();}
  function autoNext(){if(autoLeft===0||$("jj-demo-cabinet")?.hidden)return;const w=window.JJ_WALLET;if(!w||w.getBalance()<bet*(ante?1.25:1)){stopAuto();say("Auto stopped: insufficient demo credits.");return;}spin();if(autoLeft!==Infinity)autoLeft--;if(autoLeft!==0)autoTimer=setTimeout(autoNext,turbo?120:650);else say("Auto spin sequence complete.");}
  function open(){makeCabinet();$("jj-demo-cabinet").hidden=false;document.body.classList.add("jj-game-open");sync();say("Containment is stable. Good luck, operator.");}
  function close(){stopAuto();const root=$("jj-demo-cabinet");if(root)root.hidden=true;document.body.classList.remove("jj-game-open");}
  function spin(){
    if(busy)return;const w=window.JJ_WALLET;const wager=bet*(ante?1.25:1);if(!w||w.getBalance()<wager){say("Insufficient demo credits. Reset your demo balance to continue.");return;}
    busy=true;sync();w.balance-=wager;w.record("BET",-wager,"Bio Hazard 1000 demo spin"+(ante?" + ante":""));w.notify();
    const cells=board(),counts={};cells.forEach((s,i)=>(counts[s]??=[]).push(i));
    let win=0,hits=[];Object.keys(counts).forEach(s=>{if(counts[s].length>=8){win+=wager*PAY[s]*(counts[s].length-7);hits.push(...counts[s]);}});
    win=Math.min(win,wager*25000);renderBoard(cells,hits);spins++;
    if(win>0){w.balance+=win;totalWon+=win;w.record("WIN",win,"Bio Hazard demo win");say("HAZARD PAYOUT: "+money(win)+" • "+hits.length+" matching symbols");}else say("No qualifying scatter clusters. The lab is still hungry.");
    w.notify();busy=false;sync();
  }
  document.addEventListener("jj:launchGame",e=>{if(e.detail?.gameId==="bio-hazard-1000")open();});
  window.JJ_DEMO_SLOT={open,close,spin};
  console.log("BIO HAZARD VECTOR REELS READY");
})();