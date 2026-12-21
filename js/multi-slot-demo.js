/* MIDNIGHT LOUNGE — ILLUSTRATED SLOT DEMOS
   Original vector symbol art; virtual-credit prototypes only.
*/
(() => {
  "use strict";
  const CONFIG = {
    "couch-lock": {
      title:"COUCH LOCK", subtitle:"7 × 7 CLUSTER PAY • GREENROOM SESSION",
      cols:7, rows:7, accent:"#7eae62", glow:"#1e422b",
      art:"assets/symbols/couch-lock.svg",
      symbols:["leaf","jar","smoke","orange","crystal","moon","mushroom","crown"],
      pay:{leaf:3,jar:4,smoke:5,orange:6,crystal:8,moon:10,mushroom:12,crown:15},
      min:5, cluster:true, description:"Cluster pays prototype — connect five or more matching symbols."
    },
    "solos-stash": {
      title:"SOLO'S STASH", subtitle:"5 × 4 • THE MIDNIGHT STASH",
      cols:5, rows:4, accent:"#c89a4a", glow:"#48301c",
      art:"assets/symbols/solos-stash.svg",
      symbols:["crown","vault","gem","money","headphones","key","seven","dice"],
      pay:{crown:15,vault:12,gem:10,money:8,headphones:6,key:5,seven:4,dice:3},
      min:3, cluster:false, description:"Three or more matching symbols anywhere pay in this prototype."
    },
    "christmas-heist": {
      title:"CHRISTMAS HEIST", subtitle:"5 × 3 • NORTH POLE VAULT JOB",
      cols:5, rows:3, accent:"#c84b43", glow:"#4b2024",
      art:"assets/symbols/christmas-heist.svg",
      symbols:["santa","gift","reindeer","sled","key","diamond","ledger","dynamite"],
      pay:{santa:15,gift:10,reindeer:8,sled:7,key:6,diamond:5,ledger:4,dynamite:3},
      min:3, cluster:false, description:"Match three or more loot symbols anywhere; feature rounds are not yet implemented."
    }
  };
  let active=null, bet=1, busy=false, spins=0, won=0;
  const $=s=>document.querySelector(s);
  const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  function pick(cfg){return cfg.symbols[Math.floor(Math.random()*cfg.symbols.length)];}
  function cells(cfg){return Array.from({length:cfg.cols*cfg.rows},()=>pick(cfg));}
  function make(){
    if($("#jj-multi-cabinet"))return;
    const root=document.createElement("section");root.id="jj-multi-cabinet";root.hidden=true;
    root.innerHTML='<div class="jj-multi-window" role="dialog" aria-modal="true"><header class="jj-multi-head"><div><small>MYITCHELL’S JUICE JOINT • ORIGINALS</small><h2 id="jj-multi-title"></h2><p id="jj-multi-subtitle"></p></div><button class="jj-multi-close" type="button" data-multi-close>✕ CLOSE</button></header><div class="jj-multi-wallet"><span>VIRTUAL CREDIT BALANCE</span><strong id="jj-multi-balance">$10,000.00</strong></div><div class="jj-multi-reel-wrap"><div id="jj-multi-reels" class="jj-multi-reels"></div></div><div class="jj-multi-message" id="jj-multi-message">Ready to play.</div><div class="jj-multi-controls"><button id="jj-multi-down" type="button" aria-label="Decrease bet">−</button><div class="jj-multi-bet">BET<strong id="jj-multi-bet">$1.00</strong></div><button id="jj-multi-up" type="button" aria-label="Increase bet">+</button><button id="jj-multi-spin" class="jj-multi-spin" type="button">SPIN</button></div><div class="jj-multi-foot"><span>SPINS <b id="jj-multi-spins">0</b></span><span>TOTAL WON <b id="jj-multi-won">$0.00</b></span><button id="jj-multi-reset" type="button">RESET DEMO CREDITS</button></div><p class="jj-multi-note">Virtual-credit prototype only. No cash value. Payouts are illustrative and not certified or audited.</p></div>';
    document.body.appendChild(root);
    root.querySelector("[data-multi-close]").onclick=close;
    $("#jj-multi-down").onclick=()=>{bet=Math.max(.2,Math.round((bet-.2)*100)/100);sync();};
    $("#jj-multi-up").onclick=()=>{bet=Math.min(100,Math.round((bet+.2)*100)/100);sync();};
    $("#jj-multi-spin").onclick=spin;
    $("#jj-multi-reset").onclick=()=>{const w=window.JJ_WALLET;if(!w)return;w.balance=10000;w.vault=0;w.record("RESET",10000,"Demo credits reset");w.notify();say("Demo credits reset to $10,000.");sync();};
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!root.hidden)close();});
  }
  function draw(list,hits=[]){
    const el=$("#jj-multi-reels");if(!el||!active)return;
    el.style.setProperty("--cols",active.cols);
    const sprite=active.art;
    el.innerHTML=list.map((id,i)=>'<div class="jj-multi-cell'+(hits.includes(i)?" hit":"")+'"><svg viewBox="0 0 100 100" role="img" aria-label="'+id+'"><use href="'+sprite+'#'+id+'"></use></svg></div>').join("");
  }
  function say(t){const el=$("#jj-multi-message");if(el)el.textContent=t;}
  function sync(){const w=window.JJ_WALLET;if(!w)return;$("#jj-multi-balance").textContent=money(w.getBalance());$("#jj-multi-bet").textContent=money(bet);$("#jj-multi-spins").textContent=spins;$("#jj-multi-won").textContent=money(won);$("#jj-multi-spin").disabled=busy||w.getBalance()<bet;}
  function open(id){
    active=CONFIG[id];if(!active)return;make();
    const root=$("#jj-multi-cabinet");root.hidden=false;
    const win=root.querySelector(".jj-multi-window");
    win.style.setProperty("--game-accent",active.accent);win.style.setProperty("--game-glow",active.glow);
    win.dataset.game=id;
    $("#jj-multi-title").textContent=active.title;$("#jj-multi-subtitle").textContent=active.subtitle;
    spins=0;won=0;draw(cells(active));sync();say(active.description);
    document.body.classList.add("jj-game-open");
  }
  function close(){const root=$("#jj-multi-cabinet");if(root)root.hidden=true;document.body.classList.remove("jj-game-open");}
  function spin(){
    if(!active||busy)return;const w=window.JJ_WALLET;
    if(!w||w.getBalance()<bet){say("Not enough demo credits. Reset to continue.");return;}
    busy=true;sync();w.balance-=bet;w.record("BET",-bet,active.title+" demo spin");w.notify();
    const board=cells(active),counts={};board.forEach((s,i)=>(counts[s]??=[]).push(i));
    let payout=0,hitCells=[];
    Object.entries(counts).forEach(([sym,idx])=>{if(idx.length>=active.min){const mult=active.pay[sym]||2;const factor=active.cluster?Math.max(1,idx.length-active.min+1):Math.min(idx.length,5);payout+=bet*mult*factor;hitCells.push(...idx);}});
    payout=Math.min(payout,bet*1000);draw(board,hitCells);spins++;
    if(payout>0){w.balance+=payout;won+=payout;w.record("WIN",payout,active.title+" demo win");say("NICE HIT — "+money(payout)+" • "+hitCells.length+" matching symbols");}
    else say("No payout this spin. Give it another go.");
    w.notify();busy=false;sync();
  }
  document.addEventListener("jj:launchGame",e=>{const id=e.detail?.gameId;if(CONFIG[id])open(id);});
  window.JJ_MULTI_DEMOS={open,close,spin};
  console.log("ILLUSTRATED LOUNGE GAME DEMOS READY");
})();