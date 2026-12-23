(function(root,factory){
 const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.SNOWBALL_BLITZ_ENGINE=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const COLS=5,ROWS=3,MAX_WIN=500,FREE_SPINS=10,RETRIGGER_SPINS=5;
 const SYMBOLS=Object.freeze(["snowflake","snowman","crystal","mountain","crate","scarf","snowball","blizzard"]);
 const WEIGHTS=Object.freeze({snowflake:.06,snowman:.14,crystal:.14,mountain:.14,crate:.14,scarf:.14,snowball:.14,blizzard:.10});
 const PAY=Object.freeze({snowman:.20,crystal:.25,mountain:.35,crate:.45,scarf:.65,snowball:.90});
 const PAYING=Object.freeze(["snowman","crystal","mountain","crate","scarf","snowball"]);
 function assertBoard(board){if(!Array.isArray(board)||board.length!==15||board.some(s=>!SYMBOLS.includes(s)))throw new TypeError("Snowball Blitz board must contain 15 valid symbols.");}
 function createRng(seed){let state=seed>>>0;return function(){state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
 function randomSymbol(random=Math.random){const roll=random();let total=0;for(const symbol of SYMBOLS){total+=WEIGHTS[symbol];if(roll<total)return symbol;}return SYMBOLS[SYMBOLS.length-1];}
 function evaluateBoard(board,wager=1){
  assertBoard(board);if(!Number.isFinite(wager)||wager<0)throw new RangeError("Wager must be non-negative and finite.");
  const resolved=board.slice(),scatterCount=board.filter(s=>s==="snowflake").length,wildPositions=board.map((s,i)=>s==="blizzard"?i:-1).filter(i=>i>=0),counts={};
  board.forEach(s=>{if(PAYING.includes(s))counts[s]=(counts[s]||0)+1;});
  let target=PAYING[0];for(const symbol of PAYING)if((counts[symbol]||0)>(counts[target]||0))target=symbol;
  const wildReels=[...new Set(wildPositions.map(i=>i%COLS))];
  for(const col of wildReels)for(let row=0;row<ROWS;row++){const index=row*COLS+col;if(resolved[index]!=="snowflake")resolved[index]=target;}
  const finalCounts={},hits=[];resolved.forEach((s,i)=>{if(PAYING.includes(s))(finalCounts[s]??=[]).push(i);});
  let basePayout=0;for(const [symbol,positions] of Object.entries(finalCounts)){if(positions.length>=3){basePayout+=wager*PAY[symbol]*Math.min(positions.length,5);hits.push(...positions);}}
  const multiplier=wildReels.length?2:1,payout=Math.min(wager*MAX_WIN,basePayout*multiplier);
  return{board:resolved,payout,basePayout,multiplier,hits:[...new Set(hits)],scatterCount,wildPositions,wildReels,target,bonusTriggered:scatterCount>=3,freeSpinsAward:scatterCount>=3?FREE_SPINS:0};
 }
 function simulate(rounds=100000,seed=20261223){
  if(!Number.isInteger(rounds)||rounds<1||rounds>10000000)throw new RangeError("Simulation rounds must be an integer from 1 to 10,000,000.");
  const random=createRng(seed);let wagered=0,paid=0,triggers=0,freeSpins=0,baseWins=0,featureWins=0,wildRounds=0;
  const play=isFree=>{const result=evaluateBoard(Array.from({length:15},()=>randomSymbol(random)),1);if(result.payout>0){if(isFree)featureWins+=result.payout;else baseWins+=result.payout;}if(result.wildReels.length)wildRounds++;return result;};
  for(let i=0;i<rounds;i++){wagered++;const result=play(false);paid+=result.payout;if(result.bonusTriggered){triggers++;let remaining=FREE_SPINS;while(remaining>0&&freeSpins<rounds*100){remaining--;freeSpins++;const fs=play(true);paid+=fs.payout;if(fs.bonusTriggered)remaining+=RETRIGGER_SPINS;}}}
  return{rounds,seed,wagered,paid,rtpPercent:paid/wagered*100,baseWin:baseWins,freeSpinWin:featureWins,bonusTriggers:triggers,freeSpins,wildRounds};
 }
 return Object.freeze({COLS,ROWS,MAX_WIN,FREE_SPINS,RETRIGGER_SPINS,SYMBOLS,WEIGHTS,PAY,assertBoard,createRng,randomSymbol,evaluateBoard,simulate});
});