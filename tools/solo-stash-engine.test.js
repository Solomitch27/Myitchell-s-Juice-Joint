"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const Engine=require("../js/solo-stash-engine.js");

test("Solo's Stash symbol weights total exactly 100% and contain only its custom roster",()=>{
  assert.equal(Object.values(Engine.WEIGHTS).reduce((a,b)=>a+b,0),1);
  assert.deepEqual(Engine.SYMBOLS,["papers","grinder","ashtray","lighter","seal","bud","bullion","safe","reserve","wild","scatter"]);
});
test("Solo's Stash creates deterministic 5x4 boards",()=>{
  const a=Engine.createBoard(Engine.createRng(27));
  const b=Engine.createBoard(Engine.createRng(27));
  assert.equal(a.length,20);
  assert.deepEqual(a,b);
  assert.ok(a.every(symbol=>Engine.SYMBOLS.includes(symbol)));
});
test("a WILD expands through its entire reel and remains a substitute",()=>{
  const board=["wild","papers","papers","papers","grinder","seal","ashtray","lighter","seal","bud","bullion","safe","reserve","papers","seal","grinder","ashtray","lighter","bud","bullion"];
  const result=Engine.evaluateBoard(board,1);
  assert.deepEqual(result.wildCells,[0,5,10,15]);
  assert.ok(result.board[0]==="wild"&&result.board[5]==="wild"&&result.board[10]==="wild"&&result.board[15]==="wild");
  assert.ok(result.wins.some(win=>win.symbol==="papers"&&win.count>=3));
});
test("SCATTER keys remain countable when an expanding WILD occupies the same reel",()=>{
  const board=["wild","papers","grinder","ashtray","lighter","scatter","scatter","scatter","seal","bud","bullion","safe","reserve","papers","seal","grinder","ashtray","lighter","bud","bullion"];
  const result=Engine.evaluateBoard(board,1);
  assert.deepEqual(result.wildCells,[0,5,10,15]);
  assert.equal(result.scatters,3);
  assert.equal(result.freeSpinsAward,10);
});
test("three or more SCATTER keys award ten Free Spins",()=>{
  const board=["scatter","papers","scatter","grinder","scatter", "papers","grinder","ashtray","lighter","seal","bud","bullion","safe","reserve","papers","grinder","ashtray","lighter","seal","bud"];
  const result=Engine.evaluateBoard(board,1);
  assert.equal(result.scatters,3);
  assert.equal(result.freeSpinsAward,10);
});
test("SCATTER keys are excluded from ordinary symbol payouts",()=>{
  const board=["scatter","scatter","scatter","scatter","scatter","papers","grinder","ashtray","lighter","seal","bud","bullion","safe","reserve","papers","grinder","ashtray","lighter","seal","bud"];
  const result=Engine.evaluateBoard(board,1);
  assert.equal(result.freeSpinsAward,10);
  assert.equal(result.wins.some(win=>win.symbol==="scatter"),false);
});
test("generated round payouts always respect the 500x cap",()=>{
  const random=Engine.createRng(500);
  for(let i=0;i<10000;i++){
    const result=Engine.evaluateBoard(Engine.createBoard(random),1);
    assert.ok(result.payout<=Engine.MAX_WIN);
  }
});
test("the seeded one-million-spin audit is repeatable and near the 96.5% prototype target",()=>{
  const first=Engine.simulate({spins:1000000,seed:20261223,bet:1});
  const second=Engine.simulate({spins:1000000,seed:20261223,bet:1});
  assert.deepEqual(first,second);
  assert.ok(first.rtp>=.955&&first.rtp<=.975,"simulated RTP was "+(first.rtp*100).toFixed(4)+"%");
  assert.ok(first.triggerRate>0&&first.freeSpinsAwarded>0);
  assert.ok(first.freeHitRate>0&&first.freeHitRate<=1,"Free Spin hit rate must use the full awarded-spin denominator");
  assert.ok(first.recentHits50x>0,"the math model must produce occasional 50x+ hits");
  assert.ok(first.paidMaxMultiplier>=50);
  assert.equal(first.wagered,1000000);
  assert.equal(first.totalReturn,first.paidReturn+first.freeReturn);
});