"use strict";
const fs=require("node:fs");
const path=require("node:path");
const Engine=require("../js/christmas-heist-engine.js");
const ROUNDS=1_000_000,SEED=20261223,TARGET=96.5,TOLERANCE=0.75;
function simulate(){
 const random=Engine.createRng(SEED),symbols=Engine.SYMBOLS;
 let basePaid=0,bonusPaid=0,triggers=0,hitRounds=0,bonusRespins=0,lockedLoot=0,maxRoundWin=0,maxFeatureWin=0;
 for(let round=0;round<ROUNDS;round++){
  const board=Array.from({length:15},()=>symbols[Math.floor(random()*symbols.length)]);
  const result=Engine.evaluateBoard(board,1);
  basePaid+=result.payout;if(result.payout>0)hitRounds++;
  let featureWin=0;
  if(result.bonusTriggered){
   triggers++;
   let state=Engine.startHold(result.giftPositions,random);
   while(state.respins>0){state=Engine.respin(state,random);bonusRespins++;}
   featureWin=Engine.payout(state,1);bonusPaid+=featureWin;
   lockedLoot+=state.locked;
   if(featureWin>maxFeatureWin)maxFeatureWin=featureWin;
  }
  const total=Math.min(Engine.MAX_WIN,result.payout+featureWin);
  if(total>maxRoundWin)maxRoundWin=total;
 }
 const baseRtp=basePaid/ROUNDS*100,bonusRtp=bonusPaid/ROUNDS*100,rtp=baseRtp+bonusRtp;
 return{auditType:"seeded engineering simulation; not independent certification",rounds:ROUNDS,seed:SEED,targetRtpPercent:TARGET,tolerancePercentagePoints:TOLERANCE,baseRtpPercent:baseRtp,holdWinRtpPercent:bonusRtp,rtpPercent:rtp,baseHitRatePercent:hitRounds/ROUNDS*100,bonusTriggers:triggers,bonusTriggerRatePercent:triggers/ROUNDS*100,averageHoldWinAward:triggers?bonusPaid/triggers:0,averageRespinsPerFeature:triggers?bonusRespins/triggers:0,averageLockedLootPerFeature:triggers?lockedLoot/triggers:0,maxObservedFeatureAward:maxFeatureWin,maxObservedRoundWin:maxRoundWin,passesTarget:Math.abs(rtp-TARGET)<=TOLERANCE};
}
const first=simulate(),second=simulate();
if(JSON.stringify(first)!==JSON.stringify(second))throw new Error("Seeded RTP audit is not deterministic.");
fs.mkdirSync("artifacts",{recursive:true});
fs.writeFileSync(path.join("artifacts","christmas-heist-rtp-audit.json"),JSON.stringify(first,null,2)+"\n");
console.log(JSON.stringify(first,null,2));
if(!first.passesTarget)process.exit(1);
