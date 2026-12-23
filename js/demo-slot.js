/* BIO HAZARD 1000 — original symbol art + calibrated scatter/tumble engine.
   Virtual-credit demo only. No cash value.
*/
(() => {
  "use strict";
  const Engine=window.BioHazardEngine;
  if(!Engine){console.error("Bio Hazard engine did not load");return;}
  const SPRITE={wild:0,testTube:1,petriDish:2,hazardTape:3,syringe:4,gasMaskFilter:5,hazmatSuit:6,radioactiveBarrel:7,mutantSkull:8,containmentCore:9,multiplier:10,scatter:11};
  let bet=1,busy=false,spins=0,totalWon=0,ante=false,turbo=false,autoLeft=0,autoTimer=null,autoRunning=false,stickyBonusMultiplier=0;
  const BETS=[.2,.4,.6,1,2,5,10,20,25,50,100,250,500,1000,2500,5000,10000,15000,20000,25000];
  const $=id=>document.getElementById(id);
  const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  function makeCabinet(){
    if($("jj-demo-cabinet"))return;
    const shell=document.createElement("section");shell.id="jj-demo-cabinet";shell.hidden=true;
    shell.innerHTML='<div class="jj-cabinet-backdrop" data-demo-close></div><div class="jj-cabinet-window" role="dialog" aria-modal="true" aria-label="Bio Hazard 1000 demo slot"><header class="jj-cabinet-head"><div class="jj-cabinet-title"><small>MYITCHELL’S JUICE JOINT PRESENTS</small><h2>BIO HAZARD <em>1000</em></h2><p>CONTAINMENT BREACH // DR. TOXIN’S LAB</p></div><div class="jj-toxin-portrait" role="img" aria-label="Dr. Toxin in his toxic laboratory"></div><button class="jj-cabinet-close" type="button" data-demo-close aria-label="Close game">✕</button></header><div class="jj-cabinet-status"><span>VIRTUAL CREDIT DEMO • NATURAL RTP ~96.5% • BUY MODELS ~96.5%</span><strong id="jj-demo-balance">$10,000.00</strong></div><div class="jj-bonus-meter" id="jj-bonus-meter"><span>STICKY BONUS MULTIPLIER</span><strong id="jj-bonus-multiplier">1×</strong><small>COLLECTED MULTIPLIERS STAY BANKED THROUGH FREE SPINS</small></div><div class="jj-hazard-frame"><div class="jj-hazard-top"><span>HAZARD REELS</span><span>6 × 5 • 8+ ANYWHERE PAYS • 10,000× MAX</span></div><div id="jj-demo-reels" class="jj-demo-reels" aria-live="polite"></div></div><div class="jj-demo-message" id="jj-demo-message">Containment is stable. Ready when you are.</div><div class="jj-demo-controls"><button type="button" id="jj-bet-down" class="jj-bet-adjust" aria-label="Decrease bet">−</button><div class="jj-demo-bet">BET <strong id="jj-demo-bet">$1.00</strong></div><button type="button" id="jj-bet-up" class="jj-bet-adjust" aria-label="Increase bet">+</button><button type="button" id="jj-demo-ante" aria-pressed="false">ANTE OFF</button><button type="button" id="jj-demo-turbo" aria-pressed="false">TURBO OFF</button><button type="button" id="jj-demo-spin" class="jj-spin-button">SPIN</button><button type="button" id="jj-demo-auto-stop">STOP AUTO</button><button type="button" id="jj-demo-buy" class="jj-bonus-buy" title="Buy 15 free spins for 100× your bet">BUY BONUS 100×</button><button type="button" id="jj-demo-breach" class="jj-bonus-buy jj-breach-buy" title="Buy an enhanced 15-spin Bio-Breach feature for 250× your bet">BIO-BREACH 250×</button></div><div class="jj-auto-row"><span>AUTO SPINS</span><button data-bh-auto="10">10</button><button data-bh-auto="25">25</button><button data-bh-auto="50">50</button><button data-bh-auto="75">75</button><button data-bh-auto="100">100</button><button data-bh-auto="Infinity">∞</button></div><div class="jj-hunt-row"><button type="button" id="jj-save-hunt" aria-pressed="false">✦ SAVE TO HUNT</button><small>ADD BIO HAZARD TO YOUR LOUNGE BONUS HUNT QUEUE</small></div><div class="jj-demo-foot"><span>SPINS <b id="jj-demo-spins">0</b></span><span>WON <b id="jj-demo-won">$0.00</b></span><button type="button" id="jj-demo-reset">RESET DEMO CREDITS</button></div><p class="jj-demo-disclaimer">Virtual credits only. No cash value. RTP is a simulated model estimate, not a certified casino return.</p></div>';
    document.body.appendChild(shell);
    shell.querySelectorAll("[data-demo-close]").forEach(el=>el.addEventListener("click",close));
    $("jj-bet-down").onclick=()=>{const i=BETS.indexOf(bet);bet=BETS[Math.max(0,(i<0?0:i)-1)];sync();};
    $("jj-bet-up").onclick=()=>{const i=BETS.indexOf(bet);bet=BETS[Math.min(BETS.length-1,(i<0?0:i)+1)];sync();};
    $("jj-demo-ante").onclick=e=>{ante=!ante;e.currentTarget.textContent=ante?"ANTE ON":"ANTE OFF";e.currentTarget.setAttribute("aria-pressed",String(ante));sync();};
    $("jj-demo-turbo").onclick=e=>{turbo=!turbo;e.currentTarget.textContent=turbo?"TURBO ON":"TURBO OFF";e.currentTarget.setAttribute("aria-pressed",String(turbo));};
    shell.querySelectorAll("[data-bh-auto]").forEach(b=>b.onclick=()=>startAuto(b.dataset.bhAuto==="Infinity"?Infinity:Number(b.dataset.bhAuto)));
    $("jj-demo-auto-stop").onclick=stopAuto;$("jj-demo-spin").onclick=spin;$("jj-demo-buy").onclick=()=>buyBonus(100);$("jj-demo-breach").onclick=()=>buyBonus(250);
    $("jj-save-hunt").onclick=toggleHunt;
    $("jj-demo-reset").onclick=()=>{const w=window.JJ_WALLET;if(!w)return;w.balance=10000;w.vault=0;w.record("RESET",10000,"Bio Hazard demo reset");w.notify();say("Demo credits reset to $10,000.00.");sync();};
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!shell.hidden)close();});
    renderBoard(Engine.makeBoard(Math.random));
  }
  function tileMarkup(tile,i){
    const id=typeof tile==="string"?tile:tile.id,index=SPRITE[id];
    const labels={wild:"Biohazard seal wild",testTube:"Test tube",petriDish:"Petri dish",hazardTape:"Hazard tape caution sign",syringe:"Syringe",gasMaskFilter:"Gas mask filter",hazmatSuit:"Hazmat suit",radioactiveBarrel:"Glowing radioactive barrel",mutantSkull:"Bio-mutant skull",containmentCore:"Containment core",multiplier:"Radioactive multiplier orb",scatter:"Bio-meltdown reactor scatter"};
    const art=index!==undefined
      ?'<span class="jj-bio-sprite" aria-hidden="true" style="--sprite-x:'+((index%4)*100/3)+'%;--sprite-y:'+(Math.floor(index/4)*50)+'%"></span>'
      :'<span class="jj-bio-letter" aria-hidden="true">'+id+'</span>';
    const extra=id==="multiplier"&&tile.value?'<span class="jj-multiplier-value">'+tile.value+'×</span>':"";
    return '<div class="jj-reel-cell '+id+'" data-cell-index="'+i+'" role="img" aria-label="'+(labels[id]||id)+(id==="multiplier"?" "+tile.value+" times":"")+'">'+art+extra+'</div>';
  }
  function renderBoard(board){
    const root=$("jj-demo-reels");if(!root)return;
    const cells=Array.isArray(board[0])?board.flat():board;
    root.style.setProperty("--cols",6);root.style.setProperty("--rows",5);
    root.innerHTML=Array.from({length:6},(_,col)=>{
      const symbols=Array.from({length:5},(_,row)=>{const i=row*6+col;return tileMarkup(cells[i],i);}).join("");
      return '<div class="jj-demo-reel-column"><div class="jj-demo-reel-strip">'+symbols+'</div></div>';
    }).join("");
  }
  function animateBoard(board,done){
    const root=$("jj-demo-reels");if(!root){done();return;}
    const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(reduced){renderBoard(board);done();return;}
    const random=Engine.makeBoard(Math.random).flat(),final=Array.isArray(board[0])?board.flat():board;
    const duration=turbo?180:450,stagger=turbo?20:70;
    root.style.setProperty("--cols",6);root.style.setProperty("--rows",5);
    root.innerHTML=Array.from({length:6},(_,col)=>{
      const symbols=Array.from({length:10},(_,slot)=>{const row=slot%5,i=row*6+col;return tileMarkup(slot<5?random[i]:final[i],i);}).join("");
      return '<div class="jj-demo-reel-column"><div class="jj-demo-reel-strip jj-column-spinning" style="--spin-duration:'+duration+'ms;--spin-delay:'+(col*stagger)+'ms">'+symbols+'</div></div>';
    }).join("");
    setTimeout(()=>{renderBoard(board);done();},duration+5*stagger+60);
  }
  function animateCascades(steps,finalBoard,done){
    const root=$("jj-demo-reels");
    const frames=Array.isArray(steps)?steps:[];
    const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(!root){done();return;}
    if(reduced){renderBoard(finalBoard);done();return;}
    if(!frames.length){animateBoard(finalBoard,done);return;}
    let index=0;
    function next(){
      if(index>=frames.length){renderBoard(finalBoard);done();return;}
      const frame=frames[index++];
      renderBoard(frame.board);
      const cells=root.querySelectorAll(".jj-reel-cell");
      for(const [x,y] of frame.wins){const cell=cells[y*6+x];if(cell)cell.classList.add("jj-cascade-hit");}
      setTimeout(()=>{
        renderBoard(frame.nextBoard);
        root.classList.add("jj-cascade-drop");
        setTimeout(()=>{root.classList.remove("jj-cascade-drop");next();},200);
      },250);
    }
    // A paid spin must show its reel motion before the first win/cascade frame.
    animateBoard(frames[0].board, next);
  }
  function say(s){const el=$("jj-demo-message");if(el)el.textContent=s;}
  function readHuntQueue(){try{const value=JSON.parse(localStorage.getItem("jj_bonus_hunt")||"[]");return Array.isArray(value)?value:[];}catch{return[];}}
  function updateHuntButton(){
    const button=$("jj-save-hunt");if(!button)return;
    const saved=readHuntQueue().includes("bio-hazard-1000");
    button.textContent=saved?"✓ SAVED TO HUNT":"✦ SAVE TO HUNT";
    button.classList.toggle("saved",saved);button.setAttribute("aria-pressed",String(saved));
  }
  function toggleHunt(){
    const queue=readHuntQueue(),saved=queue.includes("bio-hazard-1000");
    const next=saved?queue.filter(id=>id!=="bio-hazard-1000"):[...queue,"bio-hazard-1000"];
    try{localStorage.setItem("jj_bonus_hunt",JSON.stringify(next));}catch{say("BONUS HUNT STORAGE IS UNAVAILABLE IN THIS BROWSER.");return;}
    updateHuntButton();
    say(saved?"BIO HAZARD REMOVED FROM BONUS HUNT.":"BIO HAZARD SAVED TO BONUS HUNT.");
    document.dispatchEvent(new CustomEvent("jj:bonusHuntUpdate",{detail:{gameId:"bio-hazard-1000",queued:!saved}}));
  }
  function sync(){
    const w=window.JJ_WALLET,balance=w?w.getBalance():0,wager=bet*(ante?1.25:1);
    if($("jj-demo-balance"))$("jj-demo-balance").textContent=money(balance);
    if($("jj-demo-bet"))$("jj-demo-bet").textContent=money(bet)+(ante?" + ANTE":"");
    if($("jj-demo-spins"))$("jj-demo-spins").textContent=spins;
    if($("jj-demo-won"))$("jj-demo-won").textContent=money(totalWon);if($("jj-bonus-multiplier"))$("jj-bonus-multiplier").textContent=Math.max(1,stickyBonusMultiplier)+"×";updateHuntButton();
    if($("jj-demo-spin"))$("jj-demo-spin").disabled=busy||balance<wager;
    if($("jj-demo-reset"))$("jj-demo-reset").disabled=busy;if($("jj-demo-buy"))$("jj-demo-buy").disabled=busy||balance<bet*100;if($("jj-demo-breach"))$("jj-demo-breach").disabled=busy||balance<bet*250;
    if($("jj-bet-down"))$("jj-bet-down").disabled=busy||BETS.indexOf(bet)<=0;
    if($("jj-bet-up"))$("jj-bet-up").disabled=busy||BETS.indexOf(bet)>=BETS.length-1;
  }
  function stopAuto(){autoRunning=false;autoLeft=0;if(autoTimer)clearTimeout(autoTimer);autoTimer=null;}
  function startAuto(n){stopAuto();autoRunning=true;autoLeft=n;say(n===Infinity?"INFINITE AUTO SPIN RUNNING":"AUTO SPIN: "+n+" ROUNDS");autoNext();}
  function autoNext(){
    if(!autoRunning||autoLeft===0||$("jj-demo-cabinet")?.hidden)return;
    if(busy){autoTimer=setTimeout(autoNext,100);return;}
    const w=window.JJ_WALLET;
    if(!w||w.getBalance()<bet*(ante?1.25:1)){stopAuto();say("Auto stopped: insufficient demo credits.");return;}
    if(autoLeft!==Infinity)autoLeft--;
    spin(()=>{
      if(!autoRunning)return;
      if(autoLeft===0){autoRunning=false;say("AUTO SPIN SEQUENCE COMPLETE.");return;}
      autoTimer=setTimeout(autoNext,turbo?120:480);
    });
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
  function spin(onComplete){
    if(busy)return;const w=window.JJ_WALLET,wager=bet*(ante?1.25:1);
    if(!w||w.getBalance()<wager){say("Insufficient demo credits. Reset your demo balance to continue.");return;}
    busy=true;sync();w.balance-=wager;w.record("BET",-wager,"Bio Hazard 1000 tumble spin"+(ante?" + ante":""));w.notify();
    const result=Engine.paidSpin(Math.random,bet,ante),win=result.return;stickyBonusMultiplier=result.scatters>=4?result.bonus.stickyMultiplier:0;
    animateCascades(result.baseSteps,result.board,()=>{
      spins++;
      if(win>0){w.creditWin(win,"Bio Hazard 1000 simulated tumble payout");totalWon+=win;}
      if(result.scatters>=4){
        const retrigger=result.bonus.retriggers? " • "+result.bonus.retriggers+" RETRIGGER"+(result.bonus.retriggers===1?"":"S"):"";
        say("CONTAINMENT BREACH! "+result.scatters+" SCATTERS • "+result.bonus.spinsPlayed+" FREE SPINS"+retrigger+" • STICKY MULTIPLIER "+Math.max(1,result.bonus.stickyMultiplier)+"× • "+money(win)+" RETURN. LET’S GO!");
      }else if(win>0)say((win/wager>=100?"MASSIVE LAB BREAKOUT! ":win/wager>=20?"THAT’S TOXIC! ":"TUMBLE PAYOUT! ")+money(win)+" • "+result.base.toFixed(2)+" BASE + "+result.bonus.payout.toFixed(2)+" BONUS");
      else say("NO QUALIFYING 8+ MATCH. THE LAB IS STILL HUNGRY.");
      w.notify();busy=false;sync();if(typeof onComplete==="function")onComplete();
    });
  }
  function buyBonus(multiplier=100){
    if(busy||![100,250].includes(multiplier))return;
    const w=window.JJ_WALLET,cost=bet*multiplier,label=multiplier===250?"BIO-BREACH":"BONUS BUY";
    if(!w||w.getBalance()<cost){say("THE "+multiplier+"× BUY NEEDS "+money(cost)+" IN DEMO CREDITS.");return;}
    stopAuto();busy=true;sync();w.balance-=cost;w.record("BONUS BUY",-cost,"Bio Hazard 1000 • "+label+" "+multiplier+"× Free Spins");w.notify();
    const scale=Engine.CONFIG.bonusBuyScale*(multiplier===250?2.777:1);
    const bonus=Engine.playFreeSpins(Math.random,bet,Engine.CONFIG.freeSpins,Engine.CONFIG.maxWin*bet,scale);stickyBonusMultiplier=bonus.stickyMultiplier;
    animateBoard(bonus.board||Engine.makeBoard(Math.random),()=>{
      const award=bonus.payout||0;spins++;
      if(award>0){w.creditWin(award,"Bio Hazard 1000 • "+label+" "+multiplier+"× return");totalWon+=award;}
      say(label+" "+multiplier+"× COMPLETE • "+bonus.spinsPlayed+" FREE SPINS"+(bonus.retriggers?" • "+bonus.retriggers+" RETRIGGERS":"")+" • STICKY MULTIPLIER "+Math.max(1,bonus.stickyMultiplier)+"× • "+money(award)+" RETURN. "+(award>=cost*2?"THAT’S A MONSTER HIT!":"BACK TO THE LAB!"));
      w.notify();busy=false;sync();
    });
  }
  document.addEventListener("jj:bonusHuntUpdate",()=>{updateHuntButton();});
  document.addEventListener("jj:walletUpdate",()=>{if(!$("jj-demo-cabinet")?.hidden)sync();});
  window.addEventListener("jj:walletUpdate",()=>{if(!$("jj-demo-cabinet")?.hidden)sync();});
  document.addEventListener("jj:launchGame",e=>{if(e.detail?.gameId==="bio-hazard-1000")open();});
  window.JJ_DEMO_SLOT={open,close,spin};
  console.log("BIO HAZARD 1000 CALIBRATED ENGINE READY");
})();