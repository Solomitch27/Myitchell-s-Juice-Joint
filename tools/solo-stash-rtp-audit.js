"use strict";
const Engine=require("../js/solo-stash-engine.js");
const result=Engine.simulate({spins:1000000,seed:20261223,bet:1});
console.log("SOLO'S STASH — SEEDED ONE-MILLION-ROUND RTP AUDIT");
console.log(JSON.stringify({
  spins:result.spins,
  seed:result.seed,
  wagered:result.wagered,
  paidReturn:Number(result.paidReturn.toFixed(2)),
  freeSpinReturn:Number(result.freeReturn.toFixed(2)),
  estimatedRtpPercent:Number((result.rtp*100).toFixed(4)),
  baseRtpPercent:Number((result.baseRtp*100).toFixed(4)),
  freeSpinContributionPercent:Number((result.featureRtp*100).toFixed(4)),
  scatterTriggerPercent:Number((result.triggerRate*100).toFixed(4)),
  paidSpinHitPercent:Number((result.paidHitRate*100).toFixed(4)),
  freeSpinsAwarded:result.freeSpinsAwarded,
  "50xPlusHits":result.recentHits50x,
  largestObservedPaidMultiplier:Number(result.paidMaxMultiplier.toFixed(4)),
  prototypeWinCap:"500x"
},null,2));
if(result.rtp<.955||result.rtp>.975)process.exitCode=1;
