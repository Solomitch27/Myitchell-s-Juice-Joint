/* MIDNIGHT BLACKJACK — VIRTUAL-CREDIT TABLE
   European-style rules: dealer stands on soft 17, blackjack pays 3:2,
   insurance pays 2:1, split up to four hands, and double after split.
*/
(() => {
"use strict";
let deck=[],hands=[],activeHand=0,dealer=[],bet=10,phase="ready",insuranceBet=0;
const $=id=>document.getElementById(id),money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const suits=["♠","♥","♦","♣"],faces=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
function freshDeck(){deck=[];for(const s of suits)for(let i=0;i<faces.length;i++)deck.push({f:faces[i],s,v:i===0?11:i>=10?10:i+1});for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}}
function draw(){if(!deck.length)freshDeck();return deck.pop();}
function score(cards){let n=cards.reduce((a,c)=>a+c.v,0),aces=cards.filter(c=>c.f==="A").length;while(n>21&&aces){n-=10;aces--;}return n;}
function natural(cards){return cards.length===2&&score(cards)===21;}
function card(c,hidden=false){return '<div class="jj-bj-card '+(hidden?"back":"")+'">'+(hidden?"✦":'<b class="'+("♥♦".includes(c.s)?"red":"")+'">'+c.f+c.s+'</b>')+'</div>';}
function make(){
 if($("jj-blackjack"))return;
 const r=document.createElement("section");r.id="jj-blackjack";r.hidden=true;
 r.innerHTML='<div class="jj-bj-shade" data-bj-close></div><div class="jj-bj-table" role="dialog" aria-modal="true" aria-label="Midnight Blackjack"><header><div><small>THE MIDNIGHT LOUNGE • TABLE 01</small><h2>MIDNIGHT <em>BLACKJACK</em></h2><p>EUROPEAN-STYLE TABLE • DEALER STANDS ON SOFT 17</p></div><button data-bj-close>✕ CLOSE</button></header><div class="jj-bj-bank"><span>LOCAL DEMO CREDIT BALANCE <strong id="jj-bj-balance">$10,000.00</strong></span><span>TABLE BET <strong id="jj-bj-bet">$10.00</strong></span></div><div class="jj-bj-felt"><div class="jj-bj-hand"><label>DEALER <b id="jj-bj-dealer-score">—</b></label><div id="jj-bj-dealer-cards" class="jj-bj-cards"></div></div><div id="jj-bj-message" class="jj-bj-message" aria-live="polite">Place your wager and deal.</div><div class="jj-bj-hand"><label>PLAYER HANDS <b id="jj-bj-player-score">—</b></label><div id="jj-bj-player-cards" class="jj-bj-player-hands"></div></div></div><div class="jj-bj-controls"><button id="jj-bj-less" aria-label="Decrease bet">−</button><button id="jj-bj-more" aria-label="Increase bet">+</button><button id="jj-bj-deal" class="primary">DEAL</button><button type="button" data-jj-sound-toggle aria-pressed="false" title="Toggle all lounge and cabinet sound effects">SOUND ON</button><button id="jj-bj-hit" disabled>HIT</button><button id="jj-bj-stand" disabled>STAND</button><button id="jj-bj-double" disabled>DOUBLE</button><button id="jj-bj-split" disabled>SPLIT</button><button id="jj-bj-insurance" hidden>TAKE INSURANCE</button><button id="jj-bj-decline" hidden>NO INSURANCE</button></div><p class="jj-bj-disclaimer">Virtual-credit entertainment only. No cash value. Blackjack pays 3:2; insurance pays 2:1. Split up to four hands; double after split.</p></div>';
 document.body.appendChild(r);r.querySelectorAll("[data-bj-close]").forEach(x=>x.onclick=close);
 $("jj-bj-less").onclick=()=>{if(phase==="ready"){bet=Math.max(1,bet-1);sync();}};
 $("jj-bj-more").onclick=()=>{if(phase==="ready"){bet=Math.min(500,bet+1);sync();}};
 $("jj-bj-deal").onclick=start;$("jj-bj-hit").onclick=hit;$("jj-bj-stand").onclick=stand;$("jj-bj-double").onclick=doubleDown;$("jj-bj-split").onclick=splitHand;
 $("jj-bj-insurance").onclick=takeInsurance;$("jj-bj-decline").onclick=declineInsurance;
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!r.hidden)close();});
}
function message(text){const el=$("jj-bj-message");if(el)el.textContent=text;}
function render(hide=false){
 const dc=$("jj-bj-dealer-cards"),pc=$("jj-bj-player-cards");if(!dc||!pc)return;
 dc.innerHTML=dealer.map((c,i)=>card(c,hide&&i===1)).join("");
 pc.innerHTML=hands.map((hand,i)=>'<section class="jj-bj-player-hand'+(i===activeHand&&phase==="player"?" active":"")+'"><label>HAND '+(i+1)+' · '+money(hand.bet)+' <b>'+score(hand.cards)+'</b>'+(hand.splitAces?" · SPLIT ACES":"")+'</label><div class="jj-bj-cards">'+hand.cards.map(c=>card(c)).join("")+'</div></section>').join("");
 $("jj-bj-player-score").textContent=hands.length?hands.map(h=>score(h.cards)).join(" / "):"—";
 $("jj-bj-dealer-score").textContent=dealer.length?(hide?"?":score(dealer)):"—";
}
function sync(){
 const w=window.JJ_WALLET;if(!w)return;
 const hand=hands[activeHand],canPlay=phase==="player"&&!!hand&&!hand.done,canAdd=w.getBalance()>=bet;
 $("jj-bj-balance").textContent=money(w.getBalance());$("jj-bj-bet").textContent=money(bet);
 $("jj-bj-less").disabled=phase!=="ready";$("jj-bj-more").disabled=phase!=="ready";
 $("jj-bj-deal").disabled=phase!=="ready"||!canAdd;
 $("jj-bj-hit").disabled=!canPlay;$("jj-bj-stand").disabled=!canPlay;
 $("jj-bj-double").disabled=!canPlay||hand.cards.length!==2||w.getBalance()<hand.bet;
 $("jj-bj-split").disabled=!canPlay||hand.cards.length!==2||hand.cards[0].f!==hand.cards[1].f||hands.length>=4||w.getBalance()<hand.bet;
 $("jj-bj-insurance").hidden=phase!=="insurance";$("jj-bj-decline").hidden=phase!=="insurance";
 $("jj-bj-insurance").disabled=phase!=="insurance"||w.getBalance()<bet/2;
}
function open(){make();$("jj-blackjack").hidden=false;document.body.classList.add("jj-game-open");render(phase==="player"||phase==="insurance");sync();}
function close(){$("jj-blackjack").hidden=true;document.body.classList.remove("jj-game-open");}
function debit(amount,note){const w=window.JJ_WALLET;if(!w||!Number.isFinite(amount)||amount<=0||w.getBalance()<amount)return false;w.balance-=amount;w.record("BET",-amount,note);w.notify();return true;}
function start(){
 const w=window.JJ_WALLET;if(phase!=="ready"||!w||w.getBalance()<bet)return;
 freshDeck();hands=[{cards:[draw(),draw()],bet,done:false,split:false,splitAces:false,naturalEligible:true}];activeHand=0;dealer=[draw(),draw()];insuranceBet=0;
 if(!debit(bet,"Midnight Blackjack wager"))return;
 if(dealer[0].f==="A"){phase="insurance";message("DEALER SHOWS AN ACE · INSURANCE IS AVAILABLE FOR HALF YOUR BET.");}
 else if(natural(dealer)){settleDealerBlackjack();}
 else if(natural(hands[0].cards)){settleHands(true);}
 else{phase="player";message("YOUR TURN · HIT, STAND, DOUBLE OR SPLIT.");}
 render(phase==="player"||phase==="insurance");sync();
}
function takeInsurance(){
 if(phase!=="insurance")return;const amount=bet/2;
 if(!debit(amount,"Blackjack insurance wager")){message("INSUFFICIENT CREDITS FOR INSURANCE.");return;}
 insuranceBet=amount;resolveInsurance();
}
function declineInsurance(){if(phase!=="insurance")return;resolveInsurance();}
function resolveInsurance(){
 if(natural(dealer)){settleDealerBlackjack();return;}
 if(natural(hands[0].cards)){settleHands(true);return;}
 const insured=insuranceBet>0;insuranceBet=0;
 phase="player";message(insured?"INSURANCE LOST · YOUR HAND CONTINUES.":"NO INSURANCE · YOUR HAND CONTINUES.");render(true);sync();
}
function splitHand(){
 const w=window.JJ_WALLET,hand=hands[activeHand];
 if(phase!=="player"||!hand||hand.cards.length!==2||hand.cards[0].f!==hand.cards[1].f||hands.length>=4||!w||w.getBalance()<hand.bet)return;
 const [first,second]=hand.cards,aces=first.f==="A";
 if(!debit(hand.bet,"Blackjack split wager"))return;
 const firstHand={cards:[first,draw()],bet:hand.bet,done:aces,split:true,splitAces:aces,naturalEligible:false};
 const secondHand={cards:[second,draw()],bet:hand.bet,done:aces,split:true,splitAces:aces,naturalEligible:false};
 if(!aces){firstHand.done=score(firstHand.cards)===21;secondHand.done=score(secondHand.cards)===21;}
 hands.splice(activeHand,1,firstHand,secondHand);
 message(aces?"SPLIT ACES · ONE CARD EACH, HANDS STAND.":"HAND SPLIT · PLAY EACH HAND.");
 if(firstHand.done)advanceHand();else{render(true);sync();}
}
function hit(){
 const hand=hands[activeHand];if(phase!=="player"||!hand||hand.done)return;
 hand.cards.push(draw());const total=score(hand.cards);
 if(total>=21){hand.done=true;advanceHand();}else{message("HAND "+(activeHand+1)+" · "+total+" · HIT OR STAND.");render(true);sync();}
}
function stand(){const hand=hands[activeHand];if(phase!=="player"||!hand||hand.done)return;hand.done=true;advanceHand();}
function doubleDown(){
 const w=window.JJ_WALLET,hand=hands[activeHand];
 if(phase!=="player"||!hand||hand.done||hand.cards.length!==2||!w||w.getBalance()<hand.bet)return;
 if(!debit(hand.bet,"Blackjack double down"))return;
 hand.bet*=2;hand.cards.push(draw());hand.done=true;advanceHand();
}
function advanceHand(){
 const next=hands.findIndex((h,i)=>i>activeHand&&!h.done);
 if(next>=0){activeHand=next;message("HAND "+(activeHand+1)+" · "+score(hands[activeHand].cards)+" · YOUR TURN.");render(true);sync();return;}
 settleHands(false);
}
function settleDealerBlackjack(){
 phase="dealer";const w=window.JJ_WALLET,notes=[];
 if(insuranceBet>0){w.creditWin(insuranceBet*3,"Midnight Blackjack insurance payout");notes.push("INSURANCE PAID 2:1");}
 const hand=hands[0];
 if(hand&&natural(hand.cards)){w.balance+=hand.bet;w.record("RETURN",hand.bet,"Blackjack push against dealer blackjack");w.notify();notes.push("BLACKJACK PUSH");}
 else notes.push("DEALER BLACKJACK · HAND LOST");
 phase="ready";render(false);message(notes.join(" · "));sync();
}
function settleHands(playerNatural=false){
 phase="dealer";
 const allBust=hands.every(h=>score(h.cards)>21);
 if(!allBust)while(score(dealer)<17)dealer.push(draw());
 const dealerScore=score(dealer),dealerNatural=natural(dealer),w=window.JJ_WALLET,results=[];
 if(insuranceBet>0){
  if(dealerNatural){w.creditWin(insuranceBet*3,"Midnight Blackjack insurance payout");results.push("INSURANCE PAID 2:1");}
  else results.push("INSURANCE LOST");
 }
 hands.forEach((hand,index)=>{
  const p=score(hand.cards),prefix="HAND "+(index+1)+" ";
  if(p>21){results.push(prefix+"BUST");return;}
  if(dealerNatural){
   if(hand.naturalEligible&&natural(hand.cards)){w.balance+=hand.bet;w.record("RETURN",hand.bet,"Blackjack natural push");w.notify();results.push(prefix+"PUSH");}
   else results.push(prefix+"DEALER BLACKJACK");
   return;
  }
  if(hand.naturalEligible&&natural(hand.cards)){
   w.creditWin(hand.bet*2.5,"Midnight Blackjack natural 3:2 payout");results.push(prefix+"BLACKJACK 3:2");return;
  }
  if(dealerScore>21||p>dealerScore){w.creditWin(hand.bet*2,"Midnight Blackjack hand "+(index+1)+" win");results.push(prefix+"WIN");}
  else if(p===dealerScore){w.balance+=hand.bet;w.record("RETURN",hand.bet,"Blackjack push return");w.notify();results.push(prefix+"PUSH");}
  else results.push(prefix+"LOSE");
 });
 phase="ready";render(false);message(results.join(" · ")||"ROUND COMPLETE.");sync();
}
document.addEventListener("jj:launchGame",e=>{if(e.detail?.gameId==="midnight-blackjack")open();});
const blackjackApi={open,close};
if(location.hostname==="127.0.0.1"||location.hostname==="localhost")blackjackApi.__testRig=state=>{hands=(state.hands||[]).map(hand=>({...hand,cards:[...hand.cards]}));dealer=(state.dealer||[]).slice();activeHand=state.activeHand||0;phase=state.phase||"player";insuranceBet=state.insuranceBet||0;bet=state.bet||10;render(phase==="player"||phase==="insurance");sync();};
window.JJ_BLACKJACK=blackjackApi;
})();