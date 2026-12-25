/* MIDNIGHT LOUNGE — RASTER-ART SLOT DEMOS
   Original WebP symbol artwork; virtual-credit prototypes only.
*/
(() => {
  "use strict";
  const CONFIG = {
    "couch-lock": {
      title:"COUCH LOCK", subtitle:"7 × 7 CLUSTER PAY • GREENROOM SESSION",
      cols:7, rows:7, accent:"#7eae62", glow:"#1e422b",
      cabinet:"assets/optimized/neon-couch-lock-lounge.webp",
      art:"assets/symbols/couch-lock-real-art.webp", spriteAtlas:true,
      symbols:["leaf","bud","bong","papers","jar","grinder","crown","dog"],
      pay:{leaf:1.46,bud:1.94,bong:2.43,papers:2.92,jar:3.89,grinder:4.86,crown:5.83,dog:7.29},
      min:5, cluster:true, tiers:[[5,1],[6,1.4],[7,2],[8,3],[10,5],[12,8],[15,13],[20,22],[25,38],[30,65],[36,110],[49,200]], description:"7×7 connected cluster pays. Match five or more touching symbols to trigger cascading tumbles."
    },
    "solos-stash": {
      title:"SOLO'S STASH", subtitle:"5 × 4 • THE MIDNIGHT STASH",
      cols:5, rows:4, accent:"#c89a4a", glow:"#48301c",
      cabinet:"assets/games/solo-stash/cabinet.webp",
      symbolPath:"assets/games/solo-stash/symbols/",
      spriteAtlas:false,
      spriteIndices:{ashtray:0,bud:1,bullion:2,grinder:3,lighter:4,"private-stash":5,"reserve-jar":6,"rolling-papers":7,safe:8,"scatter-key":9,wild:10},
      symbols:["ashtray","bud","bullion","grinder","lighter","private-stash","reserve-jar","rolling-papers","safe","scatter-key","wild"],
      pay:{ashtray:3,bud:4,bullion:12,grinder:5,lighter:6,"private-stash":8,"reserve-jar":10,"rolling-papers":3,safe:15,"scatter-key":0,wild:0},
      min:3, cluster:false, description:"Three or more matching symbols anywhere pay. A gold WILD expands to fill its entire reel and substitutes for the most frequent paying symbol on the board."
    },
    "christmas-heist": {
      title:"CHRISTMAS HEIST", subtitle:"5 × 3 • NORTH POLE VAULT JOB",
      cols:5, rows:3, accent:"#c84b43", glow:"#4b2024",
      art:"assets/optimized/christmas-heist-symbol-atlas.webp",
      spriteAtlas:true,spriteCols:4,spriteRows:2,
      spriteIndices:{santa:0,gift:1,reindeer:2,sled:3,key:4,diamond:5,ledger:6,dynamite:7},
      symbols:["santa","gift","reindeer","sled","key","diamond","ledger","dynamite"],
      pay:{santa:15,gift:10,reindeer:8,sled:7,key:6,diamond:5,ledger:4,dynamite:3},
      min:3, cluster:false, description:"Match three or more loot symbols anywhere. Four or more Gift symbols trigger Hold & Win: gifts lock in and three respins are awarded; each new gift resets the respin counter."
    },
    "snowball-blitz": {
      title:"SNOWBALL BLITZ", subtitle:"5 × 3 • FROSTBOUND FORTUNE",
      cols:5, rows:3, accent:"#8bd5ff", glow:"#173e68",
      cabinet:"assets/optimized/snowball-blitz-enchanted-ice-slot-frame-1-.webp",
      art:"assets/optimized/neon-winter-slot-symbol-showcase-1-.webp",
      spriteAtlas:true,spriteCols:4,spriteRows:4,
      spriteIndices:{star:0,snowflake:1,pinecone:2,crescent:3,mitten:4,cocoa:5,bell:6,lantern:7,fox:8,owl:9,wolf:10,crown:11,orb:12,wild:13,scatter:14,chest:15},
      symbols:["star","snowflake","pinecone","crescent","mitten","cocoa","bell","lantern","fox","owl","wolf","crown","orb","wild","scatter","chest"],
      rtpTarget:96.5,
      pay:{star:.073,snowflake:.092,pinecone:.110,crescent:.119,mitten:.138,cocoa:.156,bell:.165,lantern:.193,fox:.211,owl:.238,wolf:.266,crown:.303,orb:.339,chest:.376,wild:0,scatter:0},
      min:3, cluster:false, description:"Match three or more symbols anywhere. Three or more Scatter symbols trigger 10 Free Spins with 2× wins. Wild substitutes for the best-paying symbol. 500× maximum win."
    }
  };
  let active=null, bet=1, busy=false, spins=0, wagered=0, won=0, bestWin=0, ante=false, turbo=false, soundEnabled=false, audioContext=null, autoLeft=0, autoTimer=null, replayTimer=null, returnFocus=null, previousOverflow="";
  const betByGame=Object.create(null);
  const BETS=[.2,.4,.6,1,2,5,10,20,25,50,100,250,500,1000,2500,5000,10000,15000,20000,25000];
  const $=s=>document.querySelector(s);
  const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  function pick(cfg){
    if(cfg.id==="solos-stash"){
      if(Math.random()<.045)return "wild";
      const paying=cfg.symbols.filter(sym=>sym!=="wild");
      return paying[Math.floor(Math.random()*paying.length)];
    }
    if(cfg.id==="snowball-blitz"){
      const roll=Math.random();
      if(roll<.03)return "scatter";
      if(roll<.04)return "wild";
      const paying=cfg.symbols.filter(sym=>sym!=="wild"&&sym!=="scatter");
      return paying[Math.floor(Math.random()*paying.length)];
    }
    return cfg.symbols[Math.floor(Math.random()*cfg.symbols.length)];
  }
  function expandSoloWilds(board,cfg){
    if(cfg.id!=="solos-stash")return {board,wildCells:[],target:null};
    const wildColumns=[];
    for(let x=0;x<cfg.cols;x++)if(Array.from({length:cfg.rows},(_,y)=>board[y*cfg.cols+x]).includes("wild"))wildColumns.push(x);
    if(!wildColumns.length)return {board,wildCells:[],target:null};
    const counts={};
    board.forEach(sym=>{if(sym!=="wild")counts[sym]=(counts[sym]||0)+1;});
    const target=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0]||"safe";
    const expanded=board.slice(),wildCells=[];
    wildColumns.forEach(x=>{for(let y=0;y<cfg.rows;y++){const i=y*cfg.cols+x;expanded[i]="wild";wildCells.push(i);}});
    return {board:expanded,wildCells,target};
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
    root.innerHTML='<div class="jj-multi-window" role="dialog" aria-modal="true"><header class="jj-multi-head"><div><small>MYITCHELL’S JUICE JOINT • ORIGINALS</small><h2 id="jj-multi-title"></h2><p id="jj-multi-subtitle"></p></div><button class="jj-multi-close" type="button" data-multi-close>✕ CLOSE</button></header><div class="jj-multi-wallet"><span>VIRTUAL CREDIT BALANCE</span><strong id="jj-multi-balance">$10,000.00</strong></div><div class="jj-multi-reel-wrap"><div id="jj-multi-reels" class="jj-multi-reels"></div></div><div class="jj-multi-message" id="jj-multi-message" aria-live="polite">Ready to play.</div><section id="jj-bonus-stage" class="jj-bonus-stage" hidden aria-live="polite"></section><section id="jj-multi-pay-panel" hidden aria-label="Game paytable"></section><div class="jj-multi-controls"><button id="jj-multi-down" class="jj-bet-adjust" type="button" aria-label="Decrease bet">−</button><div class="jj-multi-bet"><strong id="jj-multi-bet">$1.00</strong></div><button id="jj-multi-up" class="jj-bet-adjust" type="button" aria-label="Increase bet">+</button><button id="jj-multi-ante" type="button" aria-pressed="false" title="Adds 25% to each wager">ANTE OFF</button><button id="jj-multi-turbo" type="button" aria-pressed="false" title="Shortens reel animation only; does not change payouts">TURBO OFF</button><button id="jj-multi-sound" type="button" aria-pressed="false" title="Toggle game sound effects">SOUND OFF</button><button id="jj-multi-spin" class="jj-multi-spin" type="button">SPIN</button><button id="jj-multi-max" type="button" aria-label="Set maximum affordable bet" title="Maximum affordable bet">MAX BET</button><button id="jj-multi-paytable" type="button" aria-expanded="false">PAYTABLE / RULES</button><button id="jj-auto-stop" type="button">STOP AUTO</button></div><div class="jj-auto-row" hidden><span>AUTO SPINS</span><button data-auto="10">10</button><button data-auto="25">25</button><button data-auto="50">50</button><button data-auto="75">75</button><button data-auto="100">100</button><button data-auto="Infinity">∞</button></div><div class="jj-multi-foot"><span>SPINS <b id="jj-multi-spins">0</b></span><span>WAGERED <b id="jj-multi-wagered">$0.00</b></span><span>TOTAL WON <b id="jj-multi-won">$0.00</b></span><span>SESSION NET <b id="jj-multi-net">$0.00</b></span><span>BEST WIN <b id="jj-multi-best">$0.00</b></span><button id="jj-multi-reset" type="button">RESET DEMO CREDITS</button></div><p class="jj-multi-note">Virtual-credit prototype only. No cash value. Payout model is a playable prototype, not a certified or audited RTP.</p></div>';
    const frame=document.createElement("img");
    frame.className="jj-couch-cabinet-art";frame.alt="";frame.setAttribute("aria-hidden","true");frame.hidden=true;frame.decoding="async";
    const gameWindow=root.querySelector(".jj-multi-window");
    const soloStage=document.createElement("div");soloStage.className="jj-solo-cabinet-stage";gameWindow.insertBefore(soloStage,gameWindow.firstChild);soloStage.appendChild(frame);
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
    document.addEventListener("keydown",e=>{if(root.hidden)return;if(e.key==="Escape"){e.preventDefault();close();return;}if(e.code==="Space"&&!e.repeat&&!/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)&&!e.target.isContentEditable){e.preventDefault();if(!busy&&!autoRunning)spin();return;}if(e.key==="Tab"){const focusable=[...root.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.offsetParent!==null);if(!focusable.length)return;const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
  }
  function renderPaytable(){
    const panel=$("#jj-multi-pay-panel");if(!panel||!active)return;
    const rows=active.symbols.map(sym=>'<div class="jj-pay-row"><span class="jj-pay-symbol">'+sym.toUpperCase()+'</span><b>'+(sym==="wild"?(active.id==="solos-stash"?"EXPANDING WILD":active.id==="snowball-blitz"?"SUBSTITUTES":"WILD"):Number(active.pay[sym]||0)+"× BET")+'</b></div>').join("");
    const rule=active.cluster?"Clusters of 5+ identical symbols connected horizontally or vertically pay. Diagonal contacts do not connect. Winning clusters are removed, symbols above fall, and new symbols enter from the top. Cascades stop when no winning cluster remains or the 20-tumble limit is reached.":active.id==="christmas-heist"?"Three or more matching symbols anywhere pay. Four or more Gift symbols trigger the Hold & Win feature: gifts lock in, three respins are awarded, and every new gift resets the respin counter.":active.id==="solos-stash"?"Three or more matching symbols anywhere pay. A WILD symbol expands to fill its entire reel and substitutes for the most frequent paying symbol on the board.":active.id==="snowball-blitz"?"Three or more winter symbols anywhere on the 5×3 board pay. Wild substitutes for the highest-paying symbol. Three or more Scatter symbols trigger 10 Free Spins with 2× wins and no additional wager.":"Three or more matching symbols anywhere on the board pay. Each symbol pays its listed multiplier per matching symbol, capped at five symbols per type.";
    const tiers=active.cluster?'<div class="jj-pay-tier"><b>CLUSTER SIZE MULTIPLIER</b><span>'+active.tiers.map(t=>t[0]+'+ = '+t[1]+'×').join('　•　')+'</span><small>Final cluster award = symbol base value × cluster-size multiplier × bet.</small></div>':"";
    const maxByGame={"couch-lock":"1,000×","solos-stash":"500×","christmas-heist":"1,000×","snowball-blitz":"500×"};
    const foot=active.id==="snowball-blitz"?"Free Spins pay 2× with no additional wager. 96.5% RTP target; deterministic 500,000-spin simulation: 96.46%. Maximum win per paid spin: 500× wager. Virtual credits only; no cash value.":"Symbol values are base multipliers. Cluster-size bonuses multiply the symbol value and wager. Maximum win per spin: "+(maxByGame[active.id]||"15,000×")+" wager. Virtual-credit prototype payouts are illustrative, not certified RTP.";
    panel.innerHTML='<h3>'+active.title+' • PAYTABLE</h3><p>'+rule+'</p><div class="jj-pay-grid">'+rows+'</div>'+tiers+'<p class="jj-pay-foot">'+foot+'</p>';
  }
  function symbolMarkup(id){
    const index=active.spriteIndices?.[id]??active.symbols.indexOf(id);
    const cols=active.spriteCols||4,rows=active.spriteRows||2;
    if(active.spriteAtlas)return '<span class="jj-multi-symbol-art" role="img" aria-label="'+id+'" style="--sprite-x:'+((index%cols)*100/Math.max(1,cols-1))+'%;--sprite-y:'+(Math.floor(index/cols)*100/Math.max(1,rows-1))+'%;--sprite-w:'+(cols*100)+'%;--sprite-h:'+(rows*100)+'%"></span>';
    if(active.symbolPath)return '<img class="jj-multi-symbol-image" src="'+active.symbolPath+id+'.webp" width="180" height="180" alt="'+id.replace(/-/g," ")+'" loading="eager" decoding="async">';
    return '<span class="jj-multi-symbol-label" role="img" aria-label="'+id+'">'+id.replace(/-/g," ")+'</span>';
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
  function sync(){const w=window.JJ_WALLET;if(!w)return;if(active)betByGame[active.id]=bet;$("#jj-multi-balance").textContent=money(w.getBalance());$("#jj-multi-bet").textContent=money(bet)+(ante?" + ANTE":"");$("#jj-multi-spins").textContent=spins;$("#jj-multi-wagered").textContent=money(wagered);$("#jj-multi-net").textContent=money(won-wagered);$("#jj-multi-won").textContent=money(won);$("#jj-multi-best").textContent=money(bestWin);$("#jj-multi-spin").disabled=busy||w.getBalance()<bet*(ante?1.25:1);$("#jj-multi-reset").disabled=busy;$("#jj-multi-cabinet")?.querySelectorAll("[data-multi-close],.jj-couch-lobby").forEach(button=>button.disabled=busy);}
  let autoRunning=false;
  function stopAuto(){autoRunning=false;autoLeft=0;if(autoTimer)clearTimeout(autoTimer);autoTimer=null;say("Auto spins stopped.");}
  function startAuto(n){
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
    const soloStage=win.querySelector(".jj-solo-cabinet-stage");
    const header=win.querySelector(".jj-multi-head");
    if(id==="solos-stash")win.insertBefore(header,soloStage);
    else win.insertBefore(soloStage,header);
    win.style.setProperty("--game-accent",active.accent);win.style.setProperty("--game-glow",active.glow);
    const cabinetFrame=win.querySelector(".jj-couch-cabinet-art");
    const reelWrap=win.querySelector(".jj-multi-reel-wrap");
    if(cabinetFrame){cabinetFrame.hidden=!active.cabinet;if(active.cabinet&&cabinetFrame.getAttribute("src")!==active.cabinet)cabinetFrame.src=active.cabinet;}
    if(soloStage&&reelWrap){
      if(id==="solos-stash"){soloStage.appendChild(reelWrap);}
      else if(reelWrap.parentElement!==win){const walletRow=win.querySelector(".jj-multi-wallet");walletRow?.after(reelWrap);}
    }

    win.dataset.game=id;
    $("#jj-multi-title").textContent=active.title;$("#jj-multi-subtitle").textContent=active.subtitle;
    spins=0;wagered=0;won=0;bestWin=0;ante=false;turbo=false;
    $("#jj-multi-ante").textContent="ANTE OFF";$("#jj-multi-ante").setAttribute("aria-pressed","false");
    $("#jj-multi-turbo").textContent="TURBO OFF";$("#jj-multi-turbo").setAttribute("aria-pressed","false");
    $("#jj-multi-sound").textContent=soundEnabled?"SOUND ON":"SOUND OFF";$("#jj-multi-sound").setAttribute("aria-pressed",String(soundEnabled));const audioIcon=root.querySelector(".jj-couch-audio");if(audioIcon){audioIcon.textContent=soundEnabled?"♫":"♪";audioIcon.setAttribute("aria-pressed",String(soundEnabled));}const autoRow=root.querySelector(".jj-auto-row"),autoButton=root.querySelector(".jj-couch-auto");if(autoRow)autoRow.hidden=true;if(autoButton){autoButton.textContent="AUTO";autoButton.setAttribute("aria-expanded","false");}stopAuto();$("#jj-multi-pay-panel").hidden=true;$("#jj-multi-paytable").textContent="PAYTABLE / RULES";$("#jj-multi-paytable").setAttribute("aria-expanded","false");draw(cells(active));sync();say(id==="couch-lock"?"READY":active.description);
    document.body.classList.add("jj-game-open");root.querySelector("[data-multi-close]").focus();
  }
  function close(){if(busy){say("LET THE CURRENT SPIN OR REPLAY FINISH BEFORE LEAVING.");return;}stopAuto();if(replayTimer){clearTimeout(replayTimer);replayTimer=null;}const root=$("#jj-multi-cabinet");if(root)root.hidden=true;document.body.classList.remove("jj-game-open");document.body.style.overflow=previousOverflow;if(returnFocus&&returnFocus.isConnected)returnFocus.focus();returnFocus=null;}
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
    const coins=Array(active.cols*active.rows).fill(null);
    const values=[1,2,3,5,8,10,15,20];
    const value=()=>values[Math.floor(Math.random()*values.length)];
    seed.forEach(i=>{coins[i]=value();});
    let respins=3,round=0;
    panel.hidden=false;
    const paint=()=>{
      panel.innerHTML='<div class="jj-bonus-top"><small>NORTH POLE VAULT • BONUS FEATURE</small><h3>HOLD &amp; WIN</h3><p>LOCK THE LOOT • NEW GIFTS RESET THE RESPINS</p><strong>'+respins+' RESPINS LEFT</strong></div><div class="jj-bonus-grid">'+coins.map((v,i)=>'<div class="jj-bonus-cell'+(v!==null?' locked':'')+'">'+(v!==null?'<span class="jj-bonus-symbol">'+symbolMarkup("gift")+'</span><b>'+v+'×</b>':'<span>—</span>')+'</div>').join('')+'</div><div class="jj-bonus-total">LOCKED LOOT <b>'+coins.filter(v=>v!==null).reduce((a,b)=>a+b,0)+'× BET</b></div>';
    };
    paint();
    const step=()=>{
      setTimeout(()=>{
        let landed=0;
        coins.forEach((v,i)=>{
          if(v===null&&Math.random()<.19){coins[i]=value();landed++;}
        });
        round++;
        respins=landed?3:respins-1;
        paint();
        say(landed?'BONUS RESPIN '+round+' • '+landed+' NEW LOOT LOCKED':'BONUS RESPIN '+round+' • NO NEW LOOT');
        if(respins>0)step();
        else{
          const award=coins.reduce((sum,v)=>sum+(v||0),0)*wager;
          panel.hidden=true;panel.innerHTML='';
          done(award);
        }
      },turbo?260:650);
    };
    step();
  }
  function runSnowballFreeSpins(wager,done){
    const panel=$("#jj-bonus-stage");
    if(!panel){done(0,[],[]);return;}
    let remaining=10,completed=0,total=0,lastBoard=[],lastHits=[];
    panel.hidden=false;
    const paint=status=>{
      panel.innerHTML='<div class="jj-bonus-top"><small>FROSTBOUND FORTUNE • BONUS FEATURE</small><h3>10 FREE SPINS</h3><p>WILD SUBSTITUTES • 2× FREE-SPIN WINS</p><strong>'+status+'</strong></div><div class="jj-bonus-total">BONUS WIN <b>'+money(total)+'</b></div>';
    };
    paint("10 FREE SPINS READY");
    const next=()=>{
      if(remaining<=0){
        panel.innerHTML='<div class="jj-bonus-top"><small>FROSTBOUND FORTUNE • BONUS FEATURE</small><h3>FREE SPINS COMPLETE</h3><p>10 SPINS • 2× WINS • NO ADDITIONAL WAGER</p><strong>FINAL BONUS '+money(total)+'</strong></div><div class="jj-bonus-total">BONUS WIN <b>'+money(total)+'</b></div>';
        say("FREE SPINS COMPLETE • "+money(total));
        done(total,lastBoard,lastHits);
        return;
      }
      const freeBoard=cells(active);
      animateReels(freeBoard,()=>{
        playSound("stop");
        const counts={},wilds=[];
        freeBoard.forEach((sym,i)=>{
          if(sym==="wild")wilds.push(i);
          else if(sym!=="scatter")(counts[sym]??=[]).push(i);
        });
        const target=Object.entries(counts)
          .filter(([sym,idx])=>idx.length+wilds.length>=active.min)
          .sort((a,b)=>(active.pay[b[0]]||0)-(active.pay[a[0]]||0))[0]?.[0]||null;
        let win=0,hits=[];
        Object.entries(counts).forEach(([sym,idx])=>{
          const substitutions=sym===target?wilds:[];
          const matched=idx.concat(substitutions);
          if(matched.length>=active.min){
            win+=wager*(active.pay[sym]||1)*Math.min(matched.length,5)*2;
            hits.push(...matched);
          }
        });
        total=Math.min(total+win,wager*500);
        lastBoard=freeBoard.slice();lastHits=hits.slice();
        draw(freeBoard,hits);
        completed++;remaining--;
        paint("FREE SPIN "+completed+" / 10");
        say("FREE SPIN "+completed+"/10 • "+(win>0?money(win):"NO WIN")+" • BONUS "+money(total));
        setTimeout(next,turbo?160:360);
      });
    };
    next();
  }
  function spin(onComplete){
    if(!active||busy)return;
    const priorBonus=$("#jj-bonus-stage");if(priorBonus){priorBonus.hidden=true;priorBonus.innerHTML="";}
    const w=window.JJ_WALLET,wager=bet*(ante?1.25:1);
    if(!w||w.getBalance()<wager){say("Not enough demo credits. Reset to continue.");return;}
    busy=true;wagered+=wager;sync();playSound("spin");w.balance-=wager;w.record("BET",-wager,active.title+" spin"+(ante?" + ante":""));w.notify();
    let board=active.id==="couch-lock"?null:cells(active),total=0,round=0,allHits=[],bonusPlayed=false,replaySteps=[],expandedWildUsed=false;
    const finishRound=()=>{const maxByGame={"couch-lock":1000,"solos-stash":500,"christmas-heist":1000,"snowball-blitz":500};total=Math.min(total,wager*(maxByGame[active.id]||25000));const resolution=active.cluster?round+" CASCADE"+(round===1?"":"S"):(active.id==="christmas-heist"&&bonusPlayed?"HOLD & WIN":active.id==="snowball-blitz"&&bonusPlayed?"FREE SPINS":"BASE GAME");if(total>0){if(total/wager>=50){const steps=replaySteps.length?replaySteps:[{board:board.slice(),hits:allHits.slice(),nextBoard:board.slice(),win:total}];w.recordReplay({gameId:active.id,game:active.title,wager,win:total,multiplier:total/wager,rounds:round,finalBoard:board.slice(),hitCells:allHits.slice(),steps:steps.slice(0,20)});}playSound("win");w.creditWin(total,active.title+" total win");won+=total;bestWin=Math.max(bestWin,total);const multiple=total/wager;say((multiple>=100?"ABSOLUTE HEATER! ":multiple>=20?"THAT’S A JUICY HIT! ":"NICE HIT! ")+money(total)+" • "+resolution+" • NET "+money(total-wager));}else say("NO WIN • "+resolution+" • NEXT ONE COULD BE THE ONE.");draw(board,allHits);if(expandedWildUsed)say($("#jj-multi-message").textContent+" • EXPANDING WILD ACTIVATED");spins++;w.notify();busy=false;sync();if(typeof onComplete==="function")onComplete();};
    const settle=()=>{
      const groups=active.cluster?clusters(board,active):[];
      if(!active.cluster){
        let wildTarget=null;
        if(active.id==="solos-stash"){
          const expanded=expandSoloWilds(board,active);
          board=expanded.board;wildTarget=expanded.target;
          if(expanded.wildCells.length){
            expandedWildUsed=true;allHits.push(...expanded.wildCells);draw(board,expanded.wildCells);
            say("EXPANDING WILD! "+expanded.wildCells.length+" GOLD WILD POSITIONS • "+String(wildTarget).toUpperCase()+" SUBSTITUTIONS");
          }
        }
        const counts={};board.forEach((s,i)=>{if(s!=="wild"&&!(active.id==="snowball-blitz"&&s==="scatter"))(counts[s]??=[]).push(i);});
        const snowballWilds=active.id==="snowball-blitz"?board.map((s,i)=>s==="wild"?i:-1).filter(i=>i>=0):[];
        const snowballTarget=active.id==="snowball-blitz"?Object.entries(counts).filter(([sym,idx])=>idx.length+snowballWilds.length>=active.min).sort((a,b)=>(active.pay[b[0]]||0)-(active.pay[a[0]]||0))[0]?.[0]:null;
        Object.entries(counts).forEach(([sym,idx])=>{
          const wilds=active.id==="solos-stash"&&sym===wildTarget?board.map((s,i)=>s==="wild"?i:-1).filter(i=>i>=0):active.id==="snowball-blitz"&&sym===snowballTarget?snowballWilds:[];
          const matched=idx.concat(wilds);
          if(matched.length>=active.min){const mult=active.pay[sym]||1;total+=wager*mult*Math.min(matched.length,5);allHits.push(...matched);}
        });
      }else if(groups.length){
        const hits=groups.flatMap(g=>g.cells);allHits.push(...hits);
        const cascadeWin=groups.reduce((sum,g)=>sum+clusterPayout(g,wager,active),0);total+=cascadeWin;
        draw(board,hits);round++;
        say("TUMBLE "+round+" • "+groups.length+" CLUSTER"+(groups.length===1?"":"S")+" • "+money(total));
        if(round<20){const before=board.slice(),nextBoard=tumble(board,active,groups);replaySteps.push({board:before,hits:hits.slice(),nextBoard:nextBoard.slice(),win:cascadeWin});board=nextBoard;draw(board);$("#jj-multi-reels")?.classList.add("jj-tumble-drop");setTimeout(()=>{$("#jj-multi-reels")?.classList.remove("jj-tumble-drop");settle();},turbo?140:360);return;}
      }
      if(active.id==="christmas-heist"&&!bonusPlayed){
        const gifts=board.map((sym,i)=>sym==="gift"?i:-1).filter(i=>i>=0);
        if(gifts.length>=4){bonusPlayed=true;say("BONUS TRIGGERED • "+gifts.length+" GIFT COINS • HOLD & WIN");runGiftHoldFeature(gifts,wager,award=>{total+=award;finishRound();});return;}
      }
      if(active.id==="snowball-blitz"&&!bonusPlayed){
        const scatters=board.map((sym,i)=>sym==="scatter"?i:-1).filter(i=>i>=0);
        if(scatters.length>=3){
          bonusPlayed=true;allHits.push(...scatters);
          say("BONUS TRIGGERED • "+scatters.length+" SCATTER SYMBOLS • 10 FREE SPINS");
          runSnowballFreeSpins(wager,(award,lastBoard,lastHits)=>{total+=award;if(lastBoard?.length){board=lastBoard;allHits.splice(0,allHits.length,...(lastHits||[]));}finishRound();});
          return;
        }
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