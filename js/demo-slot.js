/* BIO HAZARD 1000 — original symbol art + calibrated scatter/tumble engine.
   Virtual-credit demo only. No cash value.
*/
(() => {
  "use strict";
  const Engine=window.BioHazardEngine;
  if(!Engine){console.error("Bio Hazard engine did not load");return;}
  const SPRITE={wild:0,scatter:1,barrel:2,mask:3,flask:4,specimen:5,injector:6,A:7,K:8,Q:9,J:10,"10":11,multiplier:4};
  let bet=1,busy=false,spins=0,totalWon=0,ante=false,turbo=false,autoLeft=0,autoTimer=null;
  const BETS=[.2,.4,.6,1,2,5,10,20,25,50,100,250,500,1000,2500,5000,10000,15000,20000,25000];
  const $=id=>document.getElementById(id);
  const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  function makeCabinet(){
    if($("jj-demo-cabinet"))return;
    const shell=document.createElement("section");shell.id="jj-demo-cabinet";shell.hidden=true;
    shell.innerHTML='<div class="jj-cabinet-backdrop" data-demo-close></div><div class="jj-cabinet-window" role="dialog" aria-modal="true" aria-label="Bio Hazard 1000 demo slot"><header class="jj-cabinet-head"><div class="jj-cabinet-title"><small>MYITCHELL’S JUICE JOINT PRESENTS</small><h2>BIO HAZARD <em>1000</em></h2><p>CONTAINMENT BREACH // DR. TOXIN’S LAB</p></div><div class="jj-toxin-portrait" role="img" aria-label="Dr. Toxin in his toxic laboratory"></div><button class="jj-cabinet-close" type="button" data-demo-close aria-label="Close game">✕</button></header><div class="jj-cabinet-status"><span>VIRTUAL CREDIT DEMO • RTP 96.50% SIMULATED</span><strong id="jj-demo-balance">$10,000.00</strong></div><div class="jj-hazard-frame"><div class="jj-hazard-top"><span>HAZARD REELS</span><span>6 × 5 • 8+ ANYWHERE PAYS • 15,000× MAX</span></div><div id="jj-demo-reels" class="jj-demo-reels" aria-live="polite"></div></div><div class="jj-demo-message" id="jj-demo-message">Containment is stable. Ready when you are.</div><div class="jj-demo-controls"><button type="button" id="jj-bet-down" class="jj-bet-adjust" aria-label="Decrease bet">−</button><div class="jj-demo-bet">BET <strong id="jj-demo-bet">$1.00</strong></div><button type="button" id="jj-bet-up" class="jj-bet-adjust" aria-label="Increase bet">+</button><button type="button" id="jj-demo-ante" aria-pressed="false">ANTE OFF</button><button type="button" id="jj-demo-turbo" aria-pressed="false">TURBO OFF</button><button type="button" id="jj-demo-spin" class="jj-spin-button">SPIN</button><button type="button" id="jj-demo-auto-stop">STOP AUTO</button></div><div class="jj-auto-row"><span>AUTO SPINS</span><button data-bh-auto="10">10</button><button data-bh-auto="25">25</button><button data-bh-auto="50">50</button><button data-bh-auto="75">75</button><button data-bh-auto="100">100</button><button data-bh-auto="Infinity">∞</button></div><div class="jj-demo-foot"><span>SPINS <b id="jj-demo-spins">0</b></span><span>WON <b id="jj-demo-won">$0.00</b></span><button type="button" id="jj-demo-reset">RESET DEMO CREDITS</button></div><p class="jj-demo-disclaimer">Virtual credits only. No cash value. RTP is a simulated model estimate, not a certified casino return.</p></div>';
    document.body.appendChild(shell);
    shell.querySelectorAll("[data-demo-close]").forEach(el=>el.addEventListener("click",close));
    $("jj-bet-down").onclick=()=>{const i=BETS.indexOf(bet);bet=BETS[Math.max(0,(i<0?0:i)-1)];sync();};
    $("jj-bet-up").onclick=()=>{const i=BETS.indexOf(bet);bet=BETS[Math.min(BETS.length-1,(i<0?0:i)+1)];sync();};
    $("jj-demo-ante").onclick=e=>{ante=!ante;e.currentTarget.textContent=ante?"ANTE ON":"ANTE OFF";e.currentTarget.setAttribute("aria-pressed",String(ante));sync();};
    $("jj-demo-turbo").onclick=e=>{turbo=!turbo;e.currentTarget.textContent=turbo?"TURBO ON":"TURBO OFF";e.currentTarget.setAttribute("aria-pressed",String(turbo));};
    shell.querySelectorAll("[data-bh-auto]").forEach(b=>b.onclick=()=>startAuto(b.dataset.bhAuto==="Infinity"?Infinity:Number(b.dataset.bhAuto)));
    $("jj-demo-auto-stop").onclick=stopAuto;$("jj-demo-spin").onclick=spin;
    $("jj-demo-reset").onclick=()=>{const w=window.JJ_WALLET;if(!w)return;w.balance=10000;w.vault=0;w.record("RESET",10000,"Bio Hazard demo reset");w.notify();say("Demo credits reset to $10,000.00.");sync();};
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!shell.hidden)close();});
    renderBoard(Engine.makeBoard(Math.random));
  }
  function svgSymbol(id){
    const defs='<defs><linearGradient id="metal" x2="0" y2="1"><stop stop-color="#e1e9d1"/><stop offset=".5" stop-color="#71866b"/><stop offset="1" stop-color="#18291c"/></linearGradient><radialGradient id="toxic"><stop stop-color="#e3ff91"/><stop offset=".55" stop-color="#73d44b"/><stop offset="1" stop-color="#173d20"/></radialGradient></defs>';
    const frame='<rect x="5" y="4" width="90" height="92" rx="12" fill="#09120b" stroke="#8eaf64" stroke-width="3"/><rect x="10" y="9" width="80" height="82" rx="8" fill="none" stroke="#344e31" stroke-width="2"/>';
    let art="";
    if(id==="wild")art='<path d="M17 24L50 9 83 24 87 69 50 91 13 69Z" fill="url(#metal)" stroke="#ead58e" stroke-width="4"/><circle cx="50" cy="43" r="22" fill="#173b1c" stroke="#a9d86b" stroke-width="3"/><path d="M50 25l5 11 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2Z" fill="url(#toxic)"/><text x="50" y="81" text-anchor="middle" font-size="13" font-weight="900" fill="#efffc9">WILD</text>';
    else if(id==="scatter")art='<circle cx="50" cy="47" r="31" fill="#142519" stroke="#c5df7a" stroke-width="4"/><g fill="#9eea51" stroke="#dfff9e" stroke-width="1.5"><path d="M50 20c-8 0-12 8-8 15l8 13 8-13c4-7 0-15-8-15Z"/><path d="M26 60c-4-7-1-15 7-16l17-1-8 15c-3 7-12 9-16 2Z"/><path d="M74 60c4-7 1-15-7-16l-17-1 8 15c3 7 12 9 16 2Z"/><circle cx="50" cy="47" r="8"/></g><text x="50" y="87" text-anchor="middle" fill="#efffc9" font-size="9" font-weight="900">SCATTER</text>';
    else if(id==="barrel")art='<ellipse cx="50" cy="24" rx="27" ry="9" fill="#293d2b" stroke="#d3df9d" stroke-width="3"/><path d="M23 24v46q27 19 54 0V24" fill="url(#metal)" stroke="#d3df9d" stroke-width="3"/><path d="M24 37h52M24 64h52" stroke="#253b28" stroke-width="5"/><circle cx="50" cy="49" r="15" fill="#d7e6a4" stroke="#334b2b" stroke-width="3"/><path d="M50 35l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#20391f"/>';
    else if(id==="mask")art='<path d="M22 35q28-22 56 0v32q-28 23-56 0Z" fill="url(#metal)" stroke="#dce9b7" stroke-width="3"/><path d="M29 43l-12-5-5 12 10 9M71 43l12-5 5 12-10 9" fill="none" stroke="#8cc66a" stroke-width="7"/><rect x="32" y="45" width="14" height="15" rx="5" fill="#102217" stroke="#9ce36a" stroke-width="2"/><rect x="54" y="45" width="14" height="15" rx="5" fill="#102217" stroke="#9ce36a" stroke-width="2"/><path d="M42 66h16l-8 12Z" fill="#9ce36a"/>';
    else if(id==="flask"||id==="multiplier")art='<path d="M39 15h22v8l-5 6v14l20 31q5 10-7 10H31q-12 0-7-10l20-31V29l-5-6Z" fill="url(#metal)" stroke="#dff5c2" stroke-width="3"/><path d="M34 58h32l10 17q3 6-7 6H31q-10 0-7-6Z" fill="url(#toxic)"/><circle cx="43" cy="68" r="4" fill="#eaff9c"/><circle cx="57" cy="74" r="3" fill="#eaff9c"/>';
    else if(id==="specimen")art='<path d="M33 14h34v10l-5 7v42q0 12-12 12t-12-12V31l-5-7Z" fill="url(#metal)" stroke="#dff4c7" stroke-width="3"/><path d="M39 53h22v20q0 8-11 8t-11-8Z" fill="#7cd34b"/><circle cx="50" cy="65" r="8" fill="#d8f5a0"/><path d="M45 63l5-4 5 4-2 7h-6Z" fill="#416d37"/>';
    else if(id==="injector")art='<g transform="rotate(-35 50 50)"><rect x="39" y="18" width="22" height="51" rx="5" fill="url(#metal)" stroke="#e3f3cb" stroke-width="3"/><rect x="42" y="39" width="16" height="26" fill="url(#toxic)"/><path d="M50 8v10M30 23h40M50 69v18l-4-5 4-13" stroke="#d9e9bf" stroke-width="4" stroke-linecap="round"/></g>';
    else{const letter=String(id),color=letter==="A"?"#e6edf0":letter==="K"?"#e9c477":letter==="Q"?"#d87577":"#a991e4";art='<path d="M17 25L50 10 83 25 83 75 50 90 17 75Z" fill="#152019" stroke="'+color+'" stroke-width="4"/><text x="50" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="43" font-weight="900" fill="'+color+'">'+letter+'</text>';}
    return '<svg viewBox="0 0 100 100" aria-hidden="true">'+defs+frame+art+'</svg>';
  }
  function renderBoard(board){
    const root=$("jj-demo-reels");if(!root)return;
    const cells=Array.isArray(board[0])?board.flat():board;
    root.style.setProperty("--cols",6);
    root.innerHTML=cells.map((tile,i)=>{
      const id=typeof tile==="string"?tile:tile.id;
      const extra=id==="multiplier"&&tile.value?'<span class="jj-multiplier-value">'+tile.value+'×</span>':"";
      return '<div class="jj-reel-cell '+id+'" style="--i:'+i+'" role="img" aria-label="'+id+(id==="multiplier"?" "+tile.value+" times":"")+'">'+svgSymbol(id)+extra+'</div>';
    }).join("");
  }
  function say(s){const el=$("jj-demo-message");if(el)el.textContent=s;}
  function sync(){
    const w=window.JJ_WALLET,balance=w?w.getBalance():0,wager=bet*(ante?1.25:1);
    if($("jj-demo-balance"))$("jj-demo-balance").textContent=money(balance);
    if($("jj-demo-bet"))$("jj-demo-bet").textContent=money(bet)+(ante?" + ANTE":"");
    if($("jj-demo-spins"))$("jj-demo-spins").textContent=spins;
    if($("jj-demo-won"))$("jj-demo-won").textContent=money(totalWon);
    if($("jj-demo-spin"))$("jj-demo-spin").disabled=busy||balance<wager;
    if($("jj-bet-down"))$("jj-bet-down").disabled=busy||BETS.indexOf(bet)<=0;
    if($("jj-bet-up"))$("jj-bet-up").disabled=busy||BETS.indexOf(bet)>=BETS.length-1;
  }
  function stopAuto(){autoLeft=0;if(autoTimer)clearTimeout(autoTimer);autoTimer=null;}
  function startAuto(n){stopAuto();autoLeft=n;say(n===Infinity?"INFINITE AUTO SPIN RUNNING":"AUTO SPIN: "+n+" ROUNDS");autoNext();}
  function autoNext(){
    if(autoLeft===0||$("jj-demo-cabinet")?.hidden)return;
    const w=window.JJ_WALLET;if(!w||w.getBalance()<bet*(ante?1.25:1)){stopAuto();say("Auto stopped: insufficient demo credits.");return;}
    spin();if(autoLeft!==Infinity)autoLeft--;if(autoLeft!==0)autoTimer=setTimeout(autoNext,turbo?120:650);else say("Auto spin sequence complete.");
  }
  let previousBodyOverflow="";
  function open(){
    makeCabinet();
    const root=$("jj-demo-cabinet");
    if(!root)return;
    previousBodyOverflow=document.body.style.overflow;
    root.hidden=false;
    root.setAttribute("aria-hidden","false");
    document.body.style.overflow="hidden";
    document.body.classList.add("jj-game-open");
    renderBoard(Engine.makeBoard(Math.random));sync();say("Containment is stable. Good luck, operator.");
    const closeButton=root.querySelector(".jj-cabinet-close");
    if(closeButton)closeButton.focus({preventScroll:true});
  }
  function close(){
    stopAuto();const root=$("jj-demo-cabinet");
    if(root){root.hidden=true;root.setAttribute("aria-hidden","true");}
    document.body.style.overflow=previousBodyOverflow;
    document.body.classList.remove("jj-game-open");
  }
  function spin(){
    if(busy)return;const w=window.JJ_WALLET,wager=bet*(ante?1.25:1);
    if(!w||w.getBalance()<wager){say("Insufficient demo credits. Reset your demo balance to continue.");return;}
    busy=true;sync();w.balance-=wager;w.record("BET",-wager,"Bio Hazard 1000 tumble spin"+(ante?" + ante":""));w.notify();
    const result=Engine.paidSpin(Math.random,bet,ante),win=result.return;
    renderBoard(result.board);spins++;
    if(win>0){w.balance+=win;totalWon+=win;w.record("WIN",win,"Bio Hazard 1000 simulated tumble payout");}
    if(result.scatters>=4)say("CONTAINMENT BREACH • "+result.scatters+" SCATTERS • "+money(result.scatterAward)+" SCATTER AWARD + "+money(result.bonus.payout)+" FREE-SPIN RETURN");
    else if(win>0)say("TUMBLE PAYOUT • "+money(win)+" • "+result.base.toFixed(2)+" BASE + "+result.bonus.payout.toFixed(2)+" BONUS");
    else say("No qualifying 8+ symbol match. The lab is still hungry.");
    w.notify();busy=false;sync();
  }
  document.addEventListener("jj:walletUpdate",()=>{if(!$("jj-demo-cabinet")?.hidden)sync();});
  window.addEventListener("jj:walletUpdate",()=>{if(!$("jj-demo-cabinet")?.hidden)sync();});
  document.addEventListener("jj:launchGame",e=>{if(e.detail?.gameId==="bio-hazard-1000")open();});
  window.JJ_DEMO_SLOT={open,close,spin};
  console.log("BIO HAZARD 1000 CALIBRATED ENGINE READY");
})();