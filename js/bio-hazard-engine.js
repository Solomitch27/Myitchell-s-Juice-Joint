/* BIO HAZARD 1000 — calibrated 6×5 scatter-pays engine.
   Virtual credits only. Seedable RNG and reproducible audit API.
*/
(function () {
  "use strict";
  const CONFIG = {
    cols: 6, rows: 5, minMatch: 8, maxCascades: 12, maxWin: 10000,
    scatterChance: 0.02300914692247, wildChance: 0.012, multiplierChance: 0.001,
    weights: {
      radioactiveBarrel:.16875, hazmatSuit:.16875, mutantSkull:.16875, containmentCore:.16875,
      testTube:.057798170615506, petriDish:.057798170615506, hazardTape:.057798170615506,
      syringe:.057798170615506, gasMaskFilter:.057798170615506
    },
    pay: {
            radioactiveBarrel:[0,0,0,0,0,0,0,0,0.11262,0.20825,0.34425,0.57163,0.90312,1.377,2.10375,3.23,4.86625,7.24625,10.54,14.55625,20.08125,27.09375,35.9125,47.3875,62.9,85,114.75,153,207.1875,280.5,372.9375],
      hazmatSuit:[0,0,0,0,0,0,0,0,0.12587,0.23275,0.38475,0.63888,1.00937,1.539,2.35125,3.61,5.43875,8.09875,11.78,16.26875,22.44375,30.28125,40.1375,52.9625,70.3,95,128.25,171,231.5625,313.5,416.8125],
      mutantSkull:[0,0,0,0,0,0,0,0,0.13912,0.25725,0.42525,0.70613,1.11563,1.701,2.59875,3.99,6.01125,8.95125,13.02,17.98125,24.80625,33.46875,44.3625,58.5375,77.7,105,141.75,189,255.9375,346.5,460.6875],
      containmentCore:[0,0,0,0,0,0,0,0,0.15237,0.28175,0.46575,0.77338,1.22187,1.863,2.84625,4.37,6.58375,9.80375,14.26,19.69375,27.16875,36.65625,48.5875,64.1125,85.1,115,155.25,207,280.3125,379.5,504.5625],
      testTube:[0,0,0,0,0,0,0,0,0.035,0.06,0.1,0.16,0.25,0.38,0.58,0.88,1.3,1.9,2.8,3.9,5.3,7.2,9.5,12.5,16.5,22,29,38,50,66,88],
      petriDish:[0,0,0,0,0,0,0,0,0.03,0.055,0.09,0.145,0.23,0.35,0.53,0.8,1.2,1.75,2.55,3.55,4.85,6.55,8.7,11.5,15.2,20.2,26.5,35,46,61,81],
      hazardTape:[0,0,0,0,0,0,0,0,0.026,0.048,0.08,0.13,0.205,0.31,0.47,0.71,1.06,1.55,2.25,3.15,4.3,5.8,7.7,10.2,13.4,17.8,23.5,31,41,54,72],
      syringe:[0,0,0,0,0,0,0,0,0.022,0.041,0.068,0.11,0.175,0.265,0.4,0.6,0.9,1.32,1.92,2.68,3.65,4.95,6.55,8.65,11.4,15.1,20,26.5,35,46,61],
      gasMaskFilter:[0,0,0,0,0,0,0,0,0.018,0.034,0.056,0.09,0.145,0.22,0.33,0.5,0.75,1.1,1.6,2.25,3.05,4.15,5.5,7.25,9.55,12.7,16.8,22.2,29.2,38.5,51]
    },
    multiplierTiers:[
      {weight:68,min:2,max:5},{weight:21.5,min:8,max:15},{weight:7.5,min:25,max:50},
      {weight:2.4,min:100,max:250},{weight:.6,min:500,max:1000}
    ],
    baseScale:1.28, bonusScale:4.4, bonusBuyScale:5.29,
    scatterAwards:{4:3,5:5,6:100}, freeSpins:15, retriggerSpins:5
  };
  const SYMBOLS = Object.entries(CONFIG.weights).map(([id,weight])=>({id,weight}))
    .concat([{id:"wild",weight:CONFIG.wildChance},{id:"scatter",weight:CONFIG.scatterChance},{id:"multiplier",weight:CONFIG.multiplierChance}]);
  const TOTAL_WEIGHT = SYMBOLS.reduce((s,x)=>s+x.weight,0);
  function mulberry32(seed) {
    let a=seed>>>0;
    return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  }
  function weightedPick(rng,entries,total){let n=rng()*total;for(const e of entries){n-=e.weight;if(n<0)return e.id;}return entries[entries.length-1].id;}
  function makeMultiplier(rng){
    const tier=weightedPick(rng,CONFIG.multiplierTiers.map((t,i)=>({id:i,weight:t.weight})),100),t=CONFIG.multiplierTiers[tier];
    return Math.floor(t.min+rng()*(t.max-t.min+1));
  }
  function makeTile(rng){const id=weightedPick(rng,SYMBOLS,TOTAL_WEIGHT);return id==="multiplier"?{id,value:makeMultiplier(rng)}:{id};}
  function makeBoard(rng){return Array.from({length:CONFIG.rows},()=>Array.from({length:CONFIG.cols},()=>makeTile(rng)));}
  function evaluate(board,bet,scale){
    const counts=Object.create(null),wilds=[];
    for(let y=0;y<CONFIG.rows;y++)for(let x=0;x<CONFIG.cols;x++){const t=board[y][x];if(t.id==="wild")wilds.push([x,y]);else if(CONFIG.weights[t.id])(counts[t.id]??=[]).push([x,y]);}
    const wins=[];let payout=0;
    for(const [id,coords] of Object.entries(counts)){const count=coords.length+wilds.length;if(count<CONFIG.minMatch)continue;const pay=CONFIG.pay[id][Math.min(count,30)]||0;if(pay<=0)continue;payout+=bet*pay*scale;wins.push(...coords,...wilds);}
    return {payout,wins:[...new Map(wins.map(p=>[p.join(","),p])).values()]};
  }
  function countScatters(board){let n=0;for(const row of board)for(const t of row)if(t.id==="scatter")n++;return n;}
  function tumble(rng,bet,scale,cap){
    let board=makeBoard(rng),initialBoard=board.map(row=>row.slice()),baseTotal=0,cascades=0,hit=false,multiplierSum=0,allWins=[],steps=[];
    while(cascades<CONFIG.maxCascades){
      const result=evaluate(board,bet,scale);
      if(!result.wins.length||result.payout<=0)break;
      const stepBoard=board.map(row=>row.map(tile=>({...tile})));
      const stepWins=result.wins.map(([x,y])=>[x,y]);
      hit=true;cascades++;baseTotal+=result.payout;
      const removed=new Set(result.wins.map(([x,y])=>x+","+y));
      for(let y=0;y<CONFIG.rows;y++)for(let x=0;x<CONFIG.cols;x++){
        if(board[y][x].id==="multiplier"){multiplierSum+=board[y][x].value;removed.add(x+","+y);}
      }
      allWins.push(...result.wins);
      for(let y=0;y<CONFIG.rows;y++)for(let x=0;x<CONFIG.cols;x++)if(removed.has(x+","+y))board[y][x]=makeTile(rng);
      steps.push({board:stepBoard,wins:stepWins,nextBoard:board.map(row=>row.map(tile=>({...tile})))});
      if(baseTotal*Math.max(1,multiplierSum)>=cap)break;
    }
    return {total:Math.min(baseTotal*Math.max(1,multiplierSum),cap),baseWin:baseTotal,cascades,hit,multiplierSum,board,initialBoard,allWins,steps};
  }
  function settleFreeSpin(tumbleResult,stickyMultiplier=0,cap=Infinity){
    const collected=tumbleResult.hit?Math.max(0,Number(tumbleResult.multiplierSum)||0):0;
    const nextSticky=stickyMultiplier+collected;
    const multiplier=Math.max(1,nextSticky);
    const payout=Math.min(Math.max(0,Number(tumbleResult.baseWin)||0)*multiplier,Math.max(0,cap));
    return {payout,stickyMultiplier:nextSticky,multiplier,collected};
  }
  function playFreeSpins(rng,bet,count,cap,scale=CONFIG.bonusScale){
    let spins=count,payout=0,hitSpins=0,retriggers=0,cascades=0,spinsPlayed=0,lastBoard=null,stickyMultiplier=0,multiplierCollected=0;
    while(spins>0){
      spins--;spinsPlayed++;
      const r=tumble(rng,bet,scale,Math.max(0,cap-payout));
      lastBoard=r.board;cascades+=r.cascades;if(r.hit)hitSpins++;
      const settled=settleFreeSpin(r,stickyMultiplier,Math.max(0,cap-payout));
      stickyMultiplier=settled.stickyMultiplier;multiplierCollected+=settled.collected;payout+=settled.payout;
      if(countScatters(r.initialBoard)>=3){spins+=CONFIG.retriggerSpins;retriggers++;}
      if(payout>=cap){payout=cap;break;}
    }
    return {payout,hitSpins,retriggers,cascades,spinsPlayed,stickyMultiplier,multiplierCollected,board:lastBoard};
  }
  function paidSpin(rng,bet=1,ante=false,maxWin=CONFIG.maxWin){
    const cap=Math.max(0,Number(maxWin)||0)*bet;
    const wager=bet*(ante?1.25:1),base=tumble(rng,wager,CONFIG.baseScale,cap),scatters=countScatters(base.initialBoard);
    let scatterAward=0,bonus={payout:0,hitSpins:0,retriggers:0,cascades:0,spinsPlayed:0};
    if(scatters>=4){
      const scatterValue=wager*(CONFIG.scatterAwards[Math.min(scatters,6)]||CONFIG.scatterAwards[6]);
      scatterAward=Math.min(scatterValue,Math.max(0,cap-base.total));
      bonus=playFreeSpins(rng,wager,CONFIG.freeSpins,Math.max(0,cap-base.total-scatterAward),CONFIG.bonusScale);
    }
    const returned=base.total+scatterAward+bonus.payout;
    return {wager,base:base.total,scatterAward,bonus,return:Math.min(returned,cap),hit:base.hit||scatterAward>0,scatters,board:base.board,initialBoard:base.initialBoard,baseSteps:base.steps};
  }
  function simulate({spins=100000,seed=20261220,bet=1,ante=false,maxWin=CONFIG.maxWin}={}){
    const rng=mulberry32(seed);let wagered=0,base=0,scatter=0,bonus=0,totalReturn=0,hits=0,features=0,freeSpins=0,cascades=0,largestWin=0,stickyMultiplierTotal=0;
    for(let i=0;i<spins;i++){const r=paidSpin(rng,bet,ante,maxWin);wagered+=r.wager;base+=r.base;scatter+=r.scatterAward;bonus+=r.bonus.payout;totalReturn+=r.return;if(r.hit)hits++;if(r.scatters>=4)features++;freeSpins+=r.bonus.spinsPlayed;cascades+=r.bonus.cascades;stickyMultiplierTotal+=r.bonus.stickyMultiplier||0;largestWin=Math.max(largestWin,r.return);}
    return {spins,seed,wagered,baseReturn:base,scatterReturn:scatter,bonusReturn:bonus,totalReturn,rtp:totalReturn/wagered,baseRtp:base/wagered,scatterRtp:scatter/wagered,bonusRtp:bonus/wagered,hitFrequency:hits/spins,featureFrequency:features/spins,freeSpins,cascades,averageStickyMultiplier:features?stickyMultiplierTotal/features:0,maxWin:largestWin};
  }
  function simulateBonusBuy({features=100000,seed=20261223,bet=1,costMultiplier=100,scale=CONFIG.bonusBuyScale*(costMultiplier===250?2.7626:costMultiplier/100)}={}){
    const rng=mulberry32(seed);let wagered=features*costMultiplier*bet,returned=0,spins=0,hits=0,retriggers=0,maxWin=0,stickyMultiplierTotal=0;
    for(let i=0;i<features;i++){const b=playFreeSpins(rng,bet,CONFIG.freeSpins,CONFIG.maxWin*bet,scale);returned+=b.payout;spins+=b.spinsPlayed;hits+=b.hitSpins;retriggers+=b.retriggers;stickyMultiplierTotal+=b.stickyMultiplier||0;maxWin=Math.max(maxWin,b.payout);}
    return {features,spins,hitSpins:hits,retriggers,wagered,returned,rtp:returned/wagered,costMultiplier,scale,averageReturnPerFeature:returned/features,averageStickyMultiplier:stickyMultiplierTotal/features,maxWin};
  }
  const API={CONFIG,mulberry32,makeBoard,evaluate,tumble,settleFreeSpin,playFreeSpins,paidSpin,simulate,simulateBonusBuy};
  if(typeof module!=="undefined"&&module.exports)module.exports=API;
  if(typeof window!=="undefined")window.BioHazardEngine=API;
})();