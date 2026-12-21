/* COUCH LOCK — deterministic, testable round resolver.
   Rendering is deliberately separate: the UI replays the returned event list.
   This is a local virtual-credit demo resolver, not a certified RGS. */
(function(root){
  "use strict";
  const COLS=7, ROWS=7, MAX_CASCADES=20, WIN_CAP=25000;
  function randomIndex(max,rng){
    if(rng){return Math.min(max-1,Math.floor(Math.max(0,Math.min(.999999999999,rng()))*max));}
    if(!root.crypto||!root.crypto.getRandomValues) throw new Error("Secure randomness is unavailable.");
    const range=0x100000000,limit=Math.floor(range/max)*max,buf=new Uint32Array(1);
    let value;do{root.crypto.getRandomValues(buf);value=buf[0];}while(value>=limit);
    return value%max;
  }
  function makeBoard(config,rng){
    return Array.from({length:COLS*ROWS},()=>config.symbols[randomIndex(config.symbols.length,rng)]);
  }
  function findClusters(board,config){
    const seen=new Uint8Array(COLS*ROWS),groups=[];
    for(let start=0;start<board.length;start++){
      if(seen[start])continue;
      const symbol=board[start],stack=[start],cells=[];seen[start]=1;
      while(stack.length){
        const n=stack.pop();cells.push(n);
        const x=n%COLS,y=Math.floor(n/COLS);
        const neighbors=[];
        if(x>0)neighbors.push(n-1);if(x<COLS-1)neighbors.push(n+1);
        if(y>0)neighbors.push(n-COLS);if(y<ROWS-1)neighbors.push(n+COLS);
        for(const next of neighbors)if(!seen[next]&&board[next]===symbol){seen[next]=1;stack.push(next);}
      }
      if(cells.length>=config.min)groups.push({symbol,cells,size:cells.length});
    }
    return groups;
  }
  function tumble(board,removed,config,rng){
    const gone=new Set(removed),next=Array(COLS*ROWS).fill(null);
    for(let x=0;x<COLS;x++){
      let write=ROWS-1;
      for(let y=ROWS-1;y>=0;y--){
        const at=y*COLS+x;
        if(!gone.has(at))next[write--*COLS+x]=board[at];
      }
      while(write>=0)next[write--*COLS+x]=config.symbols[randomIndex(config.symbols.length,rng)];
    }
    return next;
  }
  function groupPayout(group,wager,config){
    const tiers=config.tiers||[];
    let multiplier=tiers.length?tiers[0][1]:1;
    for(const tier of tiers)if(group.size>=tier[0])multiplier=tier[1];
    return Math.round(wager*(Number(config.pay[group.symbol])||0)*multiplier*100)/100;
  }
  function createRound(config,wager,options){
    if(!config||!Array.isArray(config.symbols)||config.symbols.length<2)throw new TypeError("A valid symbol configuration is required.");
    if(!Number.isFinite(wager)||wager<=0)throw new RangeError("Wager must be positive.");
    const rng=options&&typeof options.rng==="function"?options.rng:null;
    let board=makeBoard(config,rng),total=0,cascades=[];
    const initialBoard=board.slice();
    for(let step=0;step<MAX_CASCADES;step++){
      const groups=findClusters(board,config);
      if(!groups.length)break;
      const hits=groups.flatMap(g=>g.cells),win=groups.reduce((sum,g)=>sum+groupPayout(g,wager,config),0);
      const nextBoard=tumble(board,hits,config,rng);
      total=Math.min(WIN_CAP*wager,total+win);
      cascades.push({index:step+1,board:board.slice(),groups:groups.map(g=>({symbol:g.symbol,size:g.size,cells:g.cells.slice()})),hits,win,nextBoard:nextBoard.slice()});
      board=nextBoard;
      if(total>=WIN_CAP*wager)break;
    }
    return {initialBoard,finalBoard:board.slice(),cascades,totalWin:Math.min(WIN_CAP*wager,total),capMultiplier:WIN_CAP};
  }
  const api={COLS,ROWS,MAX_CASCADES,WIN_CAP,makeBoard,findClusters,tumble,groupPayout,createRound};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root&&root.window===root)root.COUCH_LOCK_MATH=api;
})(typeof globalThis!=="undefined"?globalThis:this);
