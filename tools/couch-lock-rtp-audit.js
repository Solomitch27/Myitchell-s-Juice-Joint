#!/usr/bin/env node
"use strict";
const math = require("../js/couch-lock-engine.js");
const config = {
  symbols:["leaf","bud","bong","papers","jar","grinder","crown","dog"],
  min:5,
  pay:{leaf:1.46,bud:1.94,bong:2.43,papers:2.92,jar:3.89,grinder:4.86,crown:5.83,dog:7.29},
  tiers:[[5,1],[6,1.4],[7,2],[8,3],[10,5],[12,8],[15,13],[20,22],[25,38],[30,65],[36,110],[49,200]]
};
const count=Math.max(1000,Number(process.argv[2])||1000000);
let state=0x51c0ffee;
function rng(){
  state^=state<<13;state^=state>>>17;state^=state<<5;
  return (state>>>0)/4294967296;
}
let returned=0,hits=0,cascades=0,maxWin=0;
for(let i=0;i<count;i++){
  const result=math.createRound(config,1,{rng});
  returned+=result.totalWin;
  if(result.totalWin>0)hits++;
  cascades+=result.cascades.length;
  if(result.totalWin>maxWin)maxWin=result.totalWin;
}
const rtpPercent=returned/count*100;
const report={
  targetRtpPercent:96.5,
  spins:count,
  theoreticalBet:count,
  simulatedReturn:returned,
  rtpPercent:Number(rtpPercent.toFixed(4)),
  hitFrequencyPercent:Number((hits/count*100).toFixed(4)),
  averageCascadesPerSpin:Number((cascades/count).toFixed(4)),
  maxObservedWinX:Number(maxWin.toFixed(2))
};
console.log(JSON.stringify(report,null,2));
if(Math.abs(rtpPercent-96.5)>0.25){
  console.error("Couch Lock simulated RTP is outside the 96.5% ±0.25% audit band.");
  process.exit(1);
}
