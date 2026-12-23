/* MIDNIGHT LOUNGE — ILLUSTRATED SLOT DEMOS
   Original vector symbol art; virtual-credit prototypes only.
*/
(() => {
  "use strict";
  const CONFIG = {
    "couch-lock": {
      title:"COUCH LOCK", subtitle:"7 × 7 CLUSTER PAY • GREENROOM SESSION",
      cols:7, rows:7, accent:"#7eae62", glow:"#1e422b",
      cabinet:"https://6c8f14189280f0bfb1f1328714061819.cdn.bubble.io/f1797855568226x558647207150645000/couch-lock-cabinet.png?_gl=1*f9wdtk*_gcl_au*MTE5MTA3MzAwNC4xNzk1MzYwNDk2*_ga*MTk5NzkwNDkwOS4xNzk1MzYwMzMz*_ga_BFPVR2DEE2*czE3OTc4NTUwMTAkbzIxJGcxJHQxNzk3ODU1MzU5JGo2MCRsMCRoMA",
      loungeArt:"https://6c8f14189280f0bfb1f1328714061819.cdn.bubble.io/f1797855589995x571020624065236900/Couch%20Lock%20Neon%20Casino%20Lounge.png?_gl=1*f9wdtk*_gcl_au*MTE5MTA3MzAwNC4xNzk1MzYwNDk2*_ga*MTk5NzkwNDkwOS4xNzk3ODU1MTAxJGo1OSRsMCRoMA",
      symbolSheet:"https://6c8f14189280f0bfb1f1328714061819.cdn.bubble.io/f1797855551862x976498462760142300/couch-lock-symbol-sheet.png?_gl=1*1w8ja8d*_gcl_au*MTE5MTA3MzAwNC4xNzk1MzYwNDk2*_ga*MTk5NzkwNDkwOS4xNzk3ODU1MTAxJGo1OSRsMCRoMA",
      art:"assets/symbols/couch-lock-real-art.webp", spriteAtlas:true,
      symbols:["leaf","bud","bong","papers","jar","grinder","crown","dog"],
      pay:{leaf:1.46,bud:1.94,bong:2.43,papers:2.92,jar:3.89,grinder:4.86,crown:5.83,dog:7.29},
      min:5, cluster:true, tiers:[[5,1],[6,1.4],[7,2],[8,3],[10,5],[12,8],[15,13],[20,22],[25,38],[30,65],[36,110],[49,200]], description:"7×7 connected cluster pays. Match five or more touching symbols to trigger cascading tumbles."
    },
    "solos-stash": {
      title:"SOLO'S STASH", subtitle:"5 × 4 • THE MIDNIGHT STASH",
      cols:5, rows:4, accent:"#10b981", glow:"#1c140d",
      cabinet:"assets/games/solos-stash.svg?v=reserve-cabinet1", art:"assets/symbols/solos-stash.svg?v=reserve-symbols1",
      symbols:["papers","grinder","ashtray","lighter","seal","bud","bullion","safe","reserve","wild","scatter"],
      pay:{papers:.02457,grinder:.03276,ashtray:.04914,lighter:.06552,seal:.09828,bud:.1638,bullion:.5733,safe:2.457,reserve:13.104,wild:0,scatter:0},
      min:3, cluster:false, freeSpinsAward:10, retriggerAward:5,
      description:"Three or more matching reserve symbols anywhere pay. The emerald vault key SCATTER awards 10 Free Spins; each additional 3+ SCATTER retriggers 5. Gold WILD symbols expand to fill their reel and substitute for paying symbols."
    },
    "christmas-heist": {
      title:"CHRISTMAS HEIST", subtitle:"5 × 3 • NORTH POLE VAULT JOB",
      cols:5, rows:3, accent:"#c84b43", glow:"#4b2024",
      art:"assets/symbols/christmas-heist.svg",
      symbols:["santa","gift","reindeer","sled","key","diamond","ledger","dynamite"],
      pay:{santa:0.2196,gift:0.1464,reindeer:0.11712,sled:0.10248,key:0.08784,diamond:0.0732,ledger:0.05856,dynamite:0.04392},
      min:3, cluster:false, description:"Match three or more loot symbols anywhere. Four or more Gift symbols trigger Hold & Win: gifts lock in and three respins are awarded; each new gift resets the respin counter."
    },
    "snowball-blitz": {
      title:"SNOWBALL BLITZ", subtitle:"5 × 3 • FROSTFALL MULTIPLIERS",
      cols:5, rows:3, accent:"#8bdcf7", glow:"#173d5a",
      cabinet:"assets/optimized/snowball-blitz-enchanted-ice-slot-frame-1-.webp", art:"assets/symbols/snowball-blitz.svg",
      symbols:["snowflake","snowman","crystal","mountain","crate","scarf","snowball","blizzard"],
      pay:{snowman:.0815,crystal:.1013,mountain:.1421,crate:.1828,scarf:.2633,snowball:.3646},
      min:3, cluster:false, freeSpinsAward:10, retriggerAward:5,
      description:"Three or more matching winter symbols anywhere pay. Three Snowflake scatters award 10 Free Spins; three or more during the feature retrigger 5. Blizzard WILD expands across its full reel and doubles a qualifying win. Maximum win 500×."
    }
  };
  let active=null, bet=1, busy=false, spins=0, wagered=0, won=0, bestWin=0, ante=false, turbo=false, soundEnabled=false, audioContext=null, autoLeft=0, autoTimer=null, replayTimer=null, returnFocus=null, previousOverflow="", freeSpinsRemaining=0, freeSpinWager=0;
  const betByGame=Object.create(null);
  const BETS=[.2,.4,.6,1,2,5,10,20,25,50,100,250,500,1000,2500,5000,10000,15000,20000,25000];
  const $=s=>document.querySelector(s);
  const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  function pick(cfg){
    if(cfg.id==="solos-stash"&&window.SOLO_STASH_ENGINE)return window.SOLO_STASH_ENGINE.randomSymbol();
    if(cfg.id==="snowball-blitz"&&window.SNOWBALL_BLITZ_ENGINE)return window.SNOWBALL_BLITZ_ENGINE.randomSymbol();
    return cfg.symbols[Math.floor(Math.random()*cfg.symbols.length)];
  }
  function cells(cfg){return Array.from({length:cfg.cols*cfg.rows},()=>pick(cfg));}
  function clusters(board,cfg){
    const seen=new Uint8Array(board.length),groups=[];
    for(let i=0;i<board.length;i++){
      if(seen[i])continue;
      const sym=board[i],stack=[i],group=[];seen[i]=1;
      while(stack.length){
        const n=stack.pop();group.push(n);
        const x=n%cfg.cols,y=Math.floor(n/cfg.cols);
        const near=[];
        if(x)near.push(n-1);if(x<cfg.cols-1)near.push(n+1);
        if(y)near.push(n-cfg.cols);if(y<cfg.rows-1)near.push(n+cfg.cols);
        for(const k of near)if(!seen[k]&&board[k]===sym){seen[k]=1;stack.push(k);}
      }
      if(group.length>=cfg.min)groups.push({sym,cells:group,size:group.length});
    }
    return groups;
  }
  function tumble(board,cfg,groups){
    const removed=new Set(groups.flatMap(g=>g.cells)),next=Array(cfg.cols*cfg.rows).fill(null);
    for(let x=0;x<cfg.cols;x++){
      let write=cfg.rows-1;
      for(let y=cfg.rows-1;y>=0;y--){
        const i=y*cfg.cols+x;
        if(!removed.has(i))next[write--*cfg.cols+x]=board[i];
      }
      while(write>=0)next[write--*cfg.cols+x]=pick(cfg);
    }
    return next;
  }
  function clusterPayout(group,wager,cfg){
    const tiers=cfg.tiers||[[5,1],[6,1.5],[7,2.5],[8,4],[10,7],[12,12],[15,20],[20,35],[25,60],[30,100],[36,180],[49,350]];
    let mult=tiers[0][1];
    for(const [count,value] of tiers)if(group.size>=count)mult=value;
    return wager*(cfg.pay[group.sym]||1)*mult;
  }
  function make(){
    if($("#jj-multi-cabinet"))return;
    const root=document.createElement("section");root.id="jj-multi-cabinet";root.hidden=true;
    root.innerHTML='<div class="jj-multi-window" role="dialog" aria-modal="true"><header class="jj-multi-head"><div><small>MYITCHELL’S JUICE JOINT • ORIGINALS</small><h2 id="jj-multi-title"></h2><p id="jj-multi-subtitle"></p></div><button class="jj-multi-close" type="button" data-multi-close>✕ CLOSE</button></header><div class="jj-multi-wallet"><span>VIRTUAL CREDIT BALANCE</span><strong id="jj-multi-balance">$10,000.00</strong><span id="jj-multi-free-spins" hidden>FREE SPINS: 0</span></div><div class="jj-multi-reel-wrap"><div id="jj-multi-reels" class="jj-multi-reels"></div></div><div class="jj-multi-message" id="jj-multi-message" aria-live="polite">Ready to play.</div><section id="jj-bonus-stage" class="jj-bonus-stage" hidden aria-live="polite"></section><section id="jj-multi-pay-panel" hidden aria-label="Game paytable"></section><div class="jj-multi-controls"><button id="jj-multi-down" class="jj-bet-adjust" type="button" aria-label="Decrease bet">−</button><div class="jj-multi-bet"><strong id="jj-multi-bet">$1.00</strong></div><button id="jj-multi-up" class="jj-bet-adjust" type="button" aria-label="Increase bet">+</button><button id="jj-multi-ante" type="button" aria-pressed="false" title="Adds 25% to each wager">ANTE OFF</button><button id="jj-multi-turbo" type="button" aria-pressed="false" title="Shortens reel animation only; does not change payouts">TURBO OFF</button><button id="jj-multi-sound" type="button" aria-pressed="false" title="Toggle game sound effects">SOUND OFF</button><button id="jj-multi-spin" class="jj-multi-spin" type="button">SPIN</button><button id="jj-multi-max" type="button" aria-label="Set maximum affordable bet" title="Maximum affordable bet">MAX BET</button><button id="jj-multi-paytable" type="button" aria-expanded="false">PAYTABLE / RULES</button><button id="jj-auto-stop" type="button">STOP AUTO</button></div><div class="jj-auto-row" hidden><span>AUTO SPINS</span><button data-auto="10">10</button><button data-auto="25">25</button><button data-auto="50">50</button><button data-auto="75">75</button><button data-auto="100">100</button><button data-auto="Infinity">∞</button></div><div class="jj-multi-foot"><span>SPINS <b id="jj-multi-spins">0</b></span><span>WAGERED <b id="jj-multi-wagered">$0.00</b></span><span>TOTAL WON <b id="jj-multi-won">$0.00</b></span><span>SESSION NET <b id="jj-multi-net">$0.00</b></span><span>BEST WIN <b id="jj-multi-best">$0.00</b></span><button id="jj-multi-reset" type="button">RESET DEMO CREDITS</button></div><p class="jj-multi-note">Virtual-credit prototype only. No cash value. Payout model is a playable prototype, not a certified or audited RTP.</p></div>';
    const frame=document.createElement("img");
    frame.className="jj-couch-cabinet-art";frame.alt="";frame.setAttribute("aria-hidden","true");frame.hidden=true;frame.decoding="async";
    const gameWindow=root.querySelector(".jj-multi-window");
    gameWindow.insertBefore(frame,gameWindow.firstChild);
    const screenMask=document.createElement("div");screenMask.className="jj-couch-screen-mask";screenMask.setAttribute("aria-hidden","true");
    const sideMarks=document.createElement("div");sideMarks.className="jj-couch-side-markings";sideMarks.setAttribute("aria-hidden","true");
    sideMarks.innerHTML='<span>7 × 7<br>CLUSTERS</span><span>20<br>MAX TUMBLES</span>';
    gameWindow.appendChild(screenMask);gameWindow.appendChild(sideMarks);
    const quickTools=document.createElement("div");quickTools.className="jj-couch-quick-tools";
    quickTools.innerHTML='<button type="button" class="jj-couch-tool jj-couch-lobby" aria-label="Return to lounge">← LOBBY</button><button type="button" class="jj-couch-tool jj-couch-audio" aria-label="Toggle sound" title="Toggle sound">♫</button><button type="button" class="jj-couch-tool jj-couch-auto" aria-label="Show auto spin options" aria-expanded="false">AUTO</button>';
    gameWindow.appendChild(quickTools);
    quickTools.querySelector(".jj-couch-lobby").onclick=close;
    quickTools.querySelector(".jj-couch-audio").onclick=()=>{soundEnabled=!soundEnabled;$("#jj-multi-sound").textContent=soundEnabled?"SOUND ON":"SOUND OFF";$("#jj-multi-sound").setAttribute("aria-pressed",String(soundEnabled));quickTools.querySelector(".jj-couch-audio").textContent=soundEnabled?"♫":"♪";quickTools.querySelector(".jj-couch-audio").setAttribute("aria-pressed",String(soundEnabled));if(soundEnabled)playSound("toggle");};
    quickTools.querySelector(".jj-couch-auto").onclick=e=>{const row=root.querySelector(".jj-auto-row"),show=row.hidden;row.hidden=!show;e.currentTarget.setAttribute("aria-expanded",String(show));e.currentTarget.textContent=show?"AUTO ×":"AUTO";};
    document.body.appendChild(root);
    root.querySelector("[data-multi-close]").onclick=close;
    $("#jj-multi-down").onclick=()=>{const i=BETS.indexOf(bet);bet=BETS[Math.max(0,(i<0?0:i)-1)];sync();};
    $("#jj-multi-up").onclick=()=>{const i=BETS.indexOf(bet);bet=BETS[Math.min(BETS.length-1,(i<0?0:i)+1)];sync();};
    $("#jj-multi-max").onclick=()=>{const available=window.JJ_WALLET?.getBalance?.()??0;const affordable=BETS.filter(v=>v*(ante?1.25:1)<=available).pop();if(!affordable){say("NOT ENOUGH DEMO CREDITS FOR THE MINIMUM BET.");return;}bet=affordable;sync();};
    $("#jj-multi-ante").onclick=e=>{ante=!ante;e.currentTarget.textContent=ante?"ANTE +25%":"ANTE OFF";e.currentTarget.setAttribute("aria-pressed",String(ante));sync();};
    $("#jj-multi-turbo").onclick=e=>{turbo=!turbo;e.currentTarget.textContent=turbo?"TURBO FAST":"TURBO OFF";e.currentTarget.setAttribute("aria-pressed",String(turbo));};
    $("#jj-multi-sound").onclick=()=>{soundEnabled=!soundEnabled;const icon=root.querySelector(".jj-couch-audio");if(icon){icon.textContent=soundEnabled?"♫":"♪";icon.setAttribute("aria-pressed",String(soundEnabled));}$("#jj-multi-sound").setAttribute("aria-pressed",String(soundEnabled));if(soundEnabled)playSound("toggle");};
    root.querySelectorAll("[data-auto]").forEach(b=>b.onclick=()=>startAuto(b.dataset.auto==="Infinity"?Infinity:Number(b.dataset.auto)));
    $("#jj-auto-stop").onclick=stopAuto;$("#jj-multi-spin").onclick=spin;
    $("#jj-multi-paytable").onclick=e=>{const panel=$("#jj-multi-pay-panel"),show=panel.hidden;panel.hidden=!show;e.currentTarget.setAttribute("aria-expanded",String(show));e.currentTarget.textContent=show?"HIDE PAYTABLE":"PAYTABLE / RULES";if(show)renderPaytable();};
    $("#jj-multi-reset").onclick=()=>{if(busy)return;const w=window.JJ_WALLET;if(!w)return;w.balance=10000;w.vault=0;w.record("RESET",10000,"Demo credits reset");w.notify();say("Demo credits reset to $10,000.");sync();};
    document.addEventListener("keydown",e=>{if(root.hidden)return;if(e.key==="Escape"){e.preventDefault();close();return;}if(e.code==="Space"&&!e.repeat&&!/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)&&!e.target.isContentEditable){e.preventDefault();if(!busy&&!autoRunning&&freeSpinsRemaining===0)spin();return;}if(e.key==="Tab"){const focusable=[...root.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.offsetParent!==null);if(!focusable.length)return;const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
  }
  function renderPaytable(){
    const panel=$("#jj-multi-pay-panel");if(!panel||!active)return;
    const symbolNames={"papers":"GOLD ROLLING PAPERS","grinder":"BRASS GRINDER","ashtray":"CRYSTAL ASHTRAY","lighter":"GOLD LIGHTER","seal":"PRIVATE STASH SEAL","bud":"EMERALD BUD","bullion":"GOLD BULLION","safe":"VAULT DIAL","reserve":"PRIVATE RESERVE JAR","wild":"EXPANDING WILD","scatter":"VAULT KEY SCATTER","snowflake":"SNOWFLAKE SCATTER","snowman":"FROST SNOWMAN","crystal":"ICE CRYSTAL","mountain":"FROSTFALL PEAK","crate":"SUPPLY CRATE","scarf":"WINTER SCARF","snowball":"ARCTIC SNOWBALL","blizzard":"BLIZZARD WILD"};
    const rows=active.symbols.map(sym=>'<div class="jj-pay-row"><span class="jj-pay-symbol">'+(symbolNames[sym]||sym.toUpperCase())+'</span><b>'+(sym==="wild"?"EXPANDS ONE FULL REEL":sym==="scatter"?"3+ AWARD FREE SPINS":active.id==="snowball-blitz"&&sym==="blizzard"?"EXPANDS FULL REEL • 2× WIN":active.id==="snowball-blitz"&&sym==="snowflake"?"3+ AWARD 10 FREE SPINS • +5 RETRIGGER":Number(active.pay[sym]||0).toFixed(4)+"× / 3+ MATCH")+'</b></div>').join("");
    const rule=active.cluster?"Clusters of 5+ identical symbols connected horizontally or vertically pay. Diagonal contacts do not connect. Winning clusters are removed, symbols above fall, and new symbols enter from the top. Cascades stop when no winning cluster remains or the 20-tumble limit is reached.":active.id==="snowball-blitz"?"Three or more matching winter symbols anywhere pay the symbol award shown. Three Snowflake scatters award 10 Free Spins; three or more Snowflakes during Free Spins retrigger 5. Blizzard WILD expands across its full reel, substitutes for a paying symbol and doubles a qualifying win. Free Spins use the triggering wager and do not deduct credits. Seeded one-million-round simulation is a diagnostic, not independent RTP certification.":active.id==="christmas-heist"?"Three or more matching symbols anywhere pay the listed fractional multiplier per matching symbol (maximum five). Four or more Gift symbols trigger Hold & Win: gifts lock in, three respins are awarded, and each new gift resets the respin counter. Seeded one-million-round engineering simulation targets 96.5% RTP; not independently certified.":active.id==="solos-stash"?"Three or more matching symbols anywhere pay at the listed symbol multiplier times the match count (maximum five). Gold WILD expands to fill its entire reel and substitutes for the most frequent paying symbol. Three SCATTER keys award 10 Free Spins; each 3+ SCATTER retriggers 5. Free Spins use the triggering wager and do not deduct credits. Prototype math target: 96.5% estimated RTP; not certified.":"Three or more matching symbols anywhere on the board pay. Each symbol pays its listed multiplier per matching symbol, capped at five symbols per type.";
    const tiers=active.cluster?'<div class="jj-pay-tier"><b>CLUSTER SIZE MULTIPLIER</b><span>'+active.tiers.map(t=>t[0]+'+ = '+t[1]+'×').join('　•　')+'</span><small>Final cluster award = symbol base value × cluster-size multiplier × bet.</small></div>':"";
    const maxByGame={"couch-lock":"1,000×","solos-stash":"500×","christmas-heist":"1,000×","snowball-blitz":"500×"};
    panel.innerHTML='<h3>'+active.title+' • PAYTABLE</h3><p>'+rule+'</p><div class="jj-pay-grid">'+rows+'</div>'+tiers+'<p class="jj-pay-foot">Symbol values are base multipliers. Cluster-size bonuses multiply the symbol value and wager. Maximum win per spin: '+(maxByGame[active.id]||"15,000×")+' wager. Virtual-credit prototype payouts are illustrative, not certified RTP.</p>';
  }
  function symbolMarkup(id){
    const index=active.symbols.indexOf(id);
    return active.spriteAtlas
      ? '<span class="jj-multi-symbol-art" role="img" aria-label="'+id+'" style="--sprite-x:'+((index%4)*100/3)+'%;--sprite-y:'+(Math.floor(index/4)*50)+'%"></span>'
      : '<svg viewBox="0 0 100 100" role="img" aria-label="'+id+'"><use href="'+active.art+'#'+id+'"></use></svg>';
  }
  function draw(list,hits=[]){
    const el=$("#jj-multi-reels");if(!el||!active)return;
    const flat=Array.isArray(list[0])?list.flat():list;
    el.style.setProperty("--cols",active.cols);el.style.setProperty("--rows",active.rows);
    el.innerHTML=Array.from({length:active.cols},(_,col)=>{
      const symbols=Array.from({length:active.rows},(_,row)=>{
        const index=row*active.cols+col,id=flat[index];
        return '<div class="jj-multi-cell'+(hits.includes(index)?" hit":"")+'" data-cell-index="'+index+'">'+symbolMarkup(id)+'</div>';
      }).join("");
      return '<div class="jj-multi-reel-column"><div class="jj-multi-reel-strip">'+symbols+'</div></div>';
    }).join("");
  }
  function animateReels(finalBoard,done){
    const el=$("#jj-multi-reels");if(!el||!active){done();return;}
    const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(reduced){draw(finalBoard);done();return;}
    const spinBoards=Array.from({length:3},()=>cells(active)),duration=turbo?680:1450,stagger=turbo?28:92;
    el.style.setProperty("--cols",active.cols);el.style.setProperty("--rows",active.rows);
    el.innerHTML=Array.from({length:active.cols},(_,col)=>{
      const strip=Array.from({length:active.rows*4},(_,slot)=>{
        const row=slot%active.rows,index=row*active.cols+col,id=slot<active.rows*3?spinBoards[Math.floor(slot/active.rows)][index]:finalBoard[index];
        return '<div class="jj-multi-cell">'+symbolMarkup(id)+'</div>';
      }).join("");
      return '<div class="jj-multi-reel-column"><div class="jj-multi-reel-strip jj-column-spinning" style="--spin-duration:'+duration+'ms;--spin-delay:'+(col*stagger)+'ms">'+strip+'</div></div>';
    }).join("");
    setTimeout(()=>{draw(finalBoard);done();},duration+(active.cols-1)*stagger+50);
  }
  function say(t){
    if(active?.id==="couch-lock"){
      if(t.startsWith("NO WIN"))t="NO WIN";
      else if(t.startsWith("NICE HIT!")||t.startsWith("THAT’S A JUICY HIT!")||t.startsWith("ABSOLUTE HEATER!"))t=t.split(" • ")[0];
      else if(t.startsWith("TUMBLE"))t=t.split(" • ")[0];
      else if(t.startsWith("AUTO SPIN"))t="AUTO SPIN";
      else if(t.startsWith("BONUS"))t="BONUS";
    }
    const el=$("#jj-multi-message");if(el)el.textContent=t;
  }
  function playSound(kind){
    if(!soundEnabled)return;
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
    try{
      if(!audioContext)audioContext=new Audio();
      if(audioContext.state==="suspended")audioContext.resume();
      const now=audioContext.currentTime;
      const notes=kind==="win"?[[523,.12],[659,.12],[784,.2]]:kind==="cascade"?[[392,.08],[523,.12]]:kind==="stop"?[[440,.045]]:kind==="toggle"?[[660,.06]]:[[150,.22]];
      notes.forEach((note,index)=>{
        const osc=audioContext.createOscillator(),gain=audioContext.createGain(),start=now+index*(kind==="win"?.11:.07);
        osc.type=kind==="spin"?"triangle":"sine";osc.frequency.setValueAtTime(note[0],start);
        if(kind==="spin")osc.frequency.exponentialRampToValueAtTime(85,start+note[1]);
        gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(kind==="spin"?.012:.025,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+note[1]);
        osc.connect(gain);gain.connect(audioContext.destination);osc.start(start);osc.stop(start+note[1]+.02);
      });
    }catch(error){console.warn("Game audio unavailable",error);}
  }
  function sync(){const w=window.JJ_WALLET;if(!w)return;if(active)betByGame[active.id]=bet;$("#jj-multi-balance").textContent=money(w.getBalance());$("#jj-multi-bet").textContent=money(bet)+(ante?" + ANTE":"");$("#jj-multi-spins").textContent=spins;$("#jj-multi-wagered").textContent=money(wagered);$("#jj-multi-net").textContent=money(won-wagered);$("#jj-multi-won").textContent=money(won);$("#jj-multi-best").textContent=money(bestWin);const freeBadge=$("#jj-multi-free-spins");if(freeBadge){freeBadge.hidden=!["solos-stash","snowball-blitz"].includes(active?.id)||freeSpinsRemaining<1;freeBadge.textContent="FREE SPINS: "+freeSpinsRemaining;}$("#jj-multi-spin").disabled=busy||freeSpinsRemaining>0||w.getBalance()<bet*(ante?1.25:1);const featureLocked=["solos-stash","snowball-blitz"].includes(active?.id)&&freeSpinsRemaining>0;["#jj-multi-down","#jj-multi-up","#jj-multi-max","#jj-multi-ante"].forEach(selector=>{const control=$(selector);if(control)control.disabled=busy||featureLocked;});[".jj-couch-auto","[data-auto]"].forEach(selector=>{$("#jj-multi-cabinet")?.querySelectorAll(selector).forEach(control=>control.disabled=busy||featureLocked);});$("#jj-multi-reset").disabled=busy||featureLocked;$("#jj-multi-cabinet")?.querySelectorAll("[data-multi-close],.jj-couch-lobby").forEach(button=>button.disabled=busy||featureLocked);}
  let autoRunning=false;
  function stopAuto(){autoRunning=false;autoLeft=0;if(autoTimer)clearTimeout(autoTimer);autoTimer=null;say("Auto spins stopped.");}
  function startAuto(n){
    if(["solos-stash","snowball-blitz"].includes(active?.id)&&freeSpinsRemaining>0){say("Free Spins are already running. Auto spins can resume after the feature.");return;}
    const rounds=n===Infinity?"infinite":String(n);
    if(!window.confirm("Start "+rounds+" "+active.title+" auto spins? You can stop at any time."))return;
    stopAuto();autoRunning=true;autoLeft=n;say(n===Infinity?"INFINITE AUTO SPIN RUNNING":"AUTO SPIN: "+n+" ROUNDS");autoNext();
  }
  function autoNext(){
    if(!autoRunning||!active)return;
    if(busy){autoTimer=setTimeout(autoNext,120);return;}
    const w=window.JJ_WALLET;
    if(!w||w.getBalance()<bet*(ante?1.25:1)){stopAuto();say("Auto stopped: insufficient demo credits.");return;}
    if(autoLeft!==Infinity)autoLeft--;
    spin(()=>{
      if(!autoRunning)return;
      if(autoLeft===0){autoRunning=false;say("AUTO SPIN SEQUENCE COMPLETE.");return;}
      autoTimer=setTimeout(autoNext,turbo?220:560);
    });
  }
  function open(id){
    active=CONFIG[id];if(!active)return;active.id=id;bet=betByGame[id]??1;make();
    const root=$("#jj-multi-cabinet");returnFocus=document.activeElement;previousOverflow=document.body.style.overflow;root.hidden=false;document.body.style.overflow="hidden";
    const win=root.querySelector(".jj-multi-window");
    win.style.setProperty("--game-accent",active.accent);win.style.setProperty("--game-glow",active.glow);
    const cabinetFrame=win.querySelector(".jj-couch-cabinet-art");
    if(cabinetFrame){
      cabinetFrame.hidden=!active.cabinet;
      if(active.cabinet&&cabinetFrame.getAttribute("src")!==active.cabinet)cabinetFrame.src=active.cabinet;
    }

    win.dataset.game=id;
    const cabinetMask=win.querySelector(".jj-couch-screen-mask"),sideMarks=win.querySelector(".jj-couch-side-markings");
    if(cabinetMask)cabinetMask.hidden=id!=="couch-lock";
    if(sideMarks)sideMarks.hidden=id!=="couch-lock";
    $("#jj-multi-title").textContent=active.title;$("#jj-multi-subtitle").textContent=active.subtitle;
    spins=0;wagered=0;won=0;bestWin=0;freeSpinsRemaining=0;freeSpinWager=0;ante=false;turbo=false;
    $("#jj-multi-ante").textContent="ANTE OFF";$("#jj-multi-ante").setAttribute("aria-pressed","false");
    $("#jj-multi-turbo").textContent="TURBO OFF";$("#jj-multi-turbo").setAttribute("aria-pressed","false");
    $("#jj-multi-sound").textContent=soundEnabled?"SOUND ON":"SOUND OFF";$("#jj-multi-sound").setAttribute("aria-pressed",String(soundEnabled));const audioIcon=root.querySelector(".jj-couch-audio");if(audioIcon){audioIcon.textContent=soundEnabled?"♫":"♪";audioIcon.setAttribute("aria-pressed",String(soundEnabled));}const autoRow=root.querySelector(".jj-auto-row"),autoButton=root.querySelector(".jj-couch-auto");if(autoRow)autoRow.hidden=true;if(autoButton){autoButton.textContent="AUTO";autoButton.setAttribute("aria-expanded","false");}stopAuto();$("#jj-multi-pay-panel").hidden=true;$("#jj-multi-paytable").textContent="PAYTABLE / RULES";$("#jj-multi-paytable").setAttribute("aria-expanded","false");draw(cells(active));sync();say(id==="couch-lock"?"READY":id==="solos-stash"?"THE PRIVATE RESERVE IS OPEN • GOOD LUCK.":active.description);
    document.body.classList.add("jj-game-open");root.querySelector("[data-multi-close]").focus();
  }
  function close(){if(busy||(["solos-stash","snowball-blitz"].includes(active?.id)&&freeSpinsRemaining>0)){say("LET THE CURRENT SPIN OR FREE SPINS FEATURE FINISH BEFORE LEAVING.");return;}stopAuto();if(replayTimer){clearTimeout(replayTimer);replayTimer=null;}const root=$("#jj-multi-cabinet");if(root)root.hidden=true;document.body.classList.remove("jj-game-open");document.body.style.overflow=previousOverflow;if(returnFocus&&returnFocus.isConnected)returnFocus.focus();returnFocus=null;}
  function replay(replayId){
    const item=window.JJ_WALLET?.getReplays?.().find(x=>x.id===replayId);
    if(!item||busy||!CONFIG[item.gameId])return false;
    open(item.gameId);busy=true;sync();
    const steps=Array.isArray(item.steps)&&item.steps.length?item.steps:[{board:item.finalBoard,hits:item.hitCells||[],nextBoard:item.finalBoard}];
    let index=0;
    const next=()=>{
      if(index>=steps.length){busy=false;sync();say("REPLAY COMPLETE • "+item.multiplier.toFixed(1)+"× BET • "+money(item.win));return;}
      const step=steps[index],board=Array.isArray(step.board)?step.board:item.finalBoard,hits=Array.isArray(step.hits)?step.hits:[];
      draw(board,hits);say("BIG WIN REPLAY • CASCADE "+(index+1)+" / "+steps.length);
      replayTimer=setTimeout(()=>{
        draw(Array.isArray(step.nextBoard)?step.nextBoard:board);
        index++;replayTimer=setTimeout(next,420);
      },720);
    };
    next();return true;
  }
  function runGiftHoldFeature(seed,wager,done){
    const panel=$("#jj-bonus-stage");if(!panel){done(0);return;}
    const engine=window.CHRISTMAS_HEIST_ENGINE;
    if(!engine){done(0);say("CHRISTMAS HEIST ENGINE FAILED TO LOAD.");return;}
    let state=engine.startHold(seed),round=0;
    panel.hidden=false;
    const paint=()=>{
      panel.innerHTML='<div class="jj-bonus-top"><small>NORTH POLE VAULT • BONUS FEATURE</small><h3>HOLD &amp; WIN</h3><p>LOCK THE LOOT • NEW GIFTS RESET THE RESPINS</p><strong>'+state.respins+' RESPINS LEFT</strong></div><div class="jj-bonus-grid">'+state.values.map((v,i)=>'<div class="jj-bonus-cell'+(v!==null?' locked':'')+'">'+(v!==null?'<span class="jj-bonus-symbol">'+symbolMarkup("gift")+'</span><b>'+v+'×</b>':'<span>—</span>')+'</div>').join('')+'</div><div class="jj-bonus-total">LOCKED LOOT <b>'+state.values.filter(v=>v!==null).reduce((a,b)=>a+b,0)+'× BET</b></div>';
    };
    paint();
    const step=()=>{
      setTimeout(()=>{
        state=engine.respin(state);
        round=state.round;
        paint();
        say(state.landed?'BONUS RESPIN '+round+' • '+state.landed+' NEW LOOT LOCKED':'BONUS RESPIN '+round+' • NO NEW LOOT');
        if(state.respins>0)step();
        else{
          const award=engine.payout(state,wager);
          panel.hidden=true;panel.innerHTML='';
          done(award);
        }
      },turbo?260:650);
    };
    step();
  }
  function spin(onComplete,isFreeSpin=false){
    if(!active||busy)return;
    if(["solos-stash","snowball-blitz"].includes(active.id)&&freeSpinsRemaining>0&&!isFreeSpin){say("Free Spins are already running.");return;}
    const w=window.JJ_WALLET,wager=isFreeSpin&&freeSpinWager>0?freeSpinWager:bet*(ante?1.25:1);
    if(!w||(!isFreeSpin&&w.getBalance()<wager)){say("Not enough demo credits. Reset to continue.");return;}
    busy=true;if(!isFreeSpin){wagered+=wager;w.balance-=wager;w.record("BET",-wager,active.title+" spin"+(ante?" + ante":""));w.notify();}
    else {freeSpinsRemaining=Math.max(0,freeSpinsRemaining-1);say("FREE SPINS • "+(freeSpinsRemaining+1)+" REMAINING");}
    sync();playSound("spin");
    let board=active.id==="couch-lock"?null:cells(active),total=0,round=0,allHits=[],bonusPlayed=false,replaySteps=[],expandedWildUsed=false,roundScatters=null;
    const finishRound=()=>{const maxByGame={"couch-lock":1000,"solos-stash":500,"christmas-heist":1000,"snowball-blitz":500};total=Math.min(total,wager*(maxByGame[active.id]||25000));const resolution=active.cluster?round+" CASCADE"+(round===1?"":"S"):(active.id==="christmas-heist"&&bonusPlayed?"HOLD & WIN":active.id==="snowball-blitz"&&isFreeSpin?"FREE SPIN":"BASE GAME");if(total>0){if(total/wager>=50){const steps=replaySteps.length?replaySteps:[{board:board.slice(),hits:allHits.slice(),nextBoard:board.slice(),win:total}];w.recordReplay({gameId:active.id,game:active.title,wager,win:total,multiplier:total/wager,rounds:round,finalBoard:board.slice(),hitCells:allHits.slice(),steps:steps.slice(0,20)});}playSound("win");w.creditWin(total,active.title+" total win");won+=total;bestWin=Math.max(bestWin,total);const multiple=total/wager;say((multiple>=100?"ABSOLUTE HEATER! ":multiple>=20?"THAT’S A JUICY HIT! ":"NICE HIT! ")+money(total)+" • "+resolution+" • NET "+money(total-wager));}else say("NO WIN • "+(active.cluster?round+" CASCADES":"BASE GAME")+" • NEXT ONE COULD BE THE ONE.");draw(board,allHits);if(expandedWildUsed)say($("#jj-multi-message").textContent+" • EXPANDING WILD ACTIVATED");spins++;w.notify();busy=false;if(["solos-stash","snowball-blitz"].includes(active.id)&&freeSpinsRemaining===0)freeSpinWager=0;sync();
      if(["solos-stash","snowball-blitz"].includes(active.id)&&freeSpinsRemaining>0){
        say("FREE SPINS • "+freeSpinsRemaining+" REMAINING");
        setTimeout(()=>spin(onComplete,true),turbo?320:760);
        return;
      }
      if(typeof onComplete==="function")onComplete();};
    const settle=()=>{
      const groups=active.cluster?clusters(board,active):[];
      if(!active.cluster){
        if(active.id==="snowball-blitz"){
          if(!window.SNOWBALL_BLITZ_ENGINE)throw new Error("Snowball Blitz math engine did not load.");
          const result=window.SNOWBALL_BLITZ_ENGINE.evaluateBoard(board,wager);
          roundScatters=result.scatterCount;board=result.board;total+=result.payout;allHits.push(...result.hits);
          if(result.wildReels.length){expandedWildUsed=true;say("BLIZZARD WILD • "+result.wildReels.length+" REEL"+(result.wildReels.length===1?"":"S")+" EXPANDED • "+result.multiplier+"× WIN");}
          if(result.hits.length)draw(board,result.hits);
        }else if(active.id==="solos-stash"){
          if(!window.SOLO_STASH_ENGINE)throw new Error("Solo's Stash math engine did not load.");
          const result=window.SOLO_STASH_ENGINE.evaluateBoard(board,wager);
          roundScatters=result.scatters;
          board=result.board;
          if(result.wildCells.length){
            expandedWildUsed=true;
            say("EXPANDING WILD! "+result.wildCells.length+" GOLD WILD POSITIONS • "+String(result.target||"RESERVE").toUpperCase()+" SUBSTITUTIONS");
          }
          total+=result.payout;
          allHits.push(...result.hits);
          if(result.hits.length)draw(board,result.hits);
        }else{
          if(!window.CHRISTMAS_HEIST_ENGINE)throw new Error("Christmas Heist math engine did not load.");
          const result=window.CHRISTMAS_HEIST_ENGINE.evaluateBoard(board,wager);
          total+=result.payout;allHits.push(...result.hits);
        }
      }else if(groups.length){
        const hits=groups.flatMap(g=>g.cells);allHits.push(...hits);
        const cascadeWin=groups.reduce((sum,g)=>sum+clusterPayout(g,wager,active),0);total+=cascadeWin;
        draw(board,hits);round++;
        say("TUMBLE "+round+" • "+groups.length+" CLUSTER"+(groups.length===1?"":"S")+" • "+money(total));
        if(round<20){const before=board.slice(),nextBoard=tumble(board,active,groups);replaySteps.push({board:before,hits:hits.slice(),nextBoard:nextBoard.slice(),win:cascadeWin});board=nextBoard;draw(board);$("#jj-multi-reels")?.classList.add("jj-tumble-drop");setTimeout(()=>{$("#jj-multi-reels")?.classList.remove("jj-tumble-drop");settle();},turbo?140:360);return;}
      }
      if(active.id==="snowball-blitz"){
        const scatters=roundScatters===null?board.filter(sym=>sym==="snowflake").length:roundScatters;
        if(scatters>=3){const awarded=isFreeSpin?active.retriggerAward:active.freeSpinsAward;if(!isFreeSpin&&freeSpinsRemaining===0)freeSpinWager=wager;freeSpinsRemaining+=awarded;say("SNOWFLAKE STORM • "+awarded+" FREE SPINS "+(isFreeSpin?"RETRIGGERED":"AWARDED"));}
        if(scatters>0&&scatters<3)say(scatters+" SNOWFLAKE SCATTER"+(scatters===1?"":"S")+" • "+(3-scatters)+" MORE TO TRIGGER FREE SPINS");
      }
      if(active.id==="solos-stash"){
        const scatters=roundScatters===null?board.filter(sym=>sym==="scatter").length:roundScatters;
        if(scatters>=3){
          const awarded=isFreeSpin?active.retriggerAward:active.freeSpinsAward;
          if(!isFreeSpin&&freeSpinsRemaining===0)freeSpinWager=wager;
          freeSpinsRemaining+=awarded;
          say("VAULT KEY BONUS • "+awarded+" FREE SPINS AWARDED");
        }
        if(scatters>0&&scatters<3)say(scatters+" SCATTER KEY"+(scatters===1?"":"S")+" • "+(3-scatters)+" MORE TO UNLOCK FREE SPINS");
      }
      if(active.id==="christmas-heist"&&!bonusPlayed){
        const result=window.CHRISTMAS_HEIST_ENGINE.evaluateBoard(board,wager);
        if(result.bonusTriggered){bonusPlayed=true;say("BONUS TRIGGERED • "+result.giftCount+" GIFT COINS • HOLD & WIN");runGiftHoldFeature(result.giftPositions,wager,award=>{total+=award;finishRound();});return;}
      }
      finishRound();
    };
    if(active.id==="couch-lock"&&window.COUCH_LOCK_MATH){
      const outcome=window.COUCH_LOCK_MATH.createRound(active,wager);
      board=outcome.finalBoard.slice();
      replaySteps=outcome.cascades.map(event=>({board:event.board.slice(),hits:event.hits.slice(),nextBoard:event.nextBoard.slice(),win:event.win}));
      animateReels(outcome.initialBoard,()=>{
        playSound("stop");
        let step=0,shownTotal=0;
        const replay=()=>{
          if(step>=outcome.cascades.length){
            total=outcome.totalWin;round=outcome.cascades.length;
            allHits=outcome.cascades.flatMap(event=>event.hits);
            finishRound();return;
          }
          const event=outcome.cascades[step];
          shownTotal=Math.min(shownTotal+event.win,wager*25000);
          draw(event.board,event.hits);
          playSound("cascade");
          say("TUMBLE "+event.index+" • "+event.groups.length+" CLUSTER"+(event.groups.length===1?"":"S")+" • "+money(shownTotal));
          setTimeout(()=>{
            const reels=$("#jj-multi-reels");
            reels?.classList.add("jj-tumble-drop");
            draw(event.nextBoard);
            setTimeout(()=>{
              reels?.classList.remove("jj-tumble-drop");
              step++;
              setTimeout(replay,turbo?110:260);
            },turbo?180:300);
          },turbo?150:380);
        };
        replay();
      });
      return;
    }
    animateReels(board,()=>{playSound("stop");settle();});
  }
  document.addEventListener("jj:launchGame",e=>{const id=e.detail?.gameId;if(CONFIG[id])open(id);});
  window.JJ_MULTI_DEMOS={open,close,spin,replay};
  console.log("ILLUSTRATED LOUNGE GAME DEMOS READY");
})();