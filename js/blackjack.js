/* MIDNIGHT BLACKJACK — STANDALONE VIRTUAL-CREDIT TABLE DEMO */
(() => {
"use strict";
let deck=[],player=[],dealer=[],bet=10,phase="ready",busy=false;
const $=id=>document.getElementById(id),money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const suits=["♠","♥","♦","♣"],faces=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
function freshDeck(){deck=[];for(const s of suits)for(let i=0;i<faces.length;i++)deck.push({f:faces[i],s,v:i===0?11:i>=10?10:i+1});for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}}
function draw(){if(!deck.length)freshDeck();return deck.pop();}
function score(hand){let n=hand.reduce((a,c)=>a+c.v,0),aces=hand.filter(c=>c.f==="A").length;while(n>21&&aces){n-=10;aces--;}return n;}
function natural(h){return h.length===2&&score(h)===21;}
function card(c,hidden=false){
  if(hidden)return '<div class="jj-bj-card back" aria-label="Face-down MJJ card"><span class="jj-bj-card-back-mark">MJJ</span></div>';
  const red="♥♦".includes(c.s),ace=c.f==="A";
  const suitClass=red?"red":"black";
  return '<div class="jj-bj-card '+(ace?"ace ":"")+' '+suitClass+'" aria-label="'+c.f+' of '+({ "♠":"Spades","♥":"Hearts","♦":"Diamonds","♣":"Clubs"}[c.s])+'"><span class="jj-bj-corner top"><b>'+c.f+'</b><i>'+c.s+'</i></span><span class="jj-bj-card-pip">'+(ace?c.s:c.s)+'</span><span class="jj-bj-corner bottom"><b>'+c.f+'</b><i>'+c.s+'</i></span></div>';
}
function make(){if($("jj-blackjack"))return;const r=document.createElement("section");r.id="jj-blackjack";r.hidden=true;r.innerHTML='<div class="jj-bj-shade" data-bj-close></div><div class="jj-bj-table" role="dialog" aria-modal="true" aria-label="Midnight Blackjack demo"><header><div><small>THE MIDNIGHT LOUNGE • TABLE 01</small><h2>MIDNIGHT <em>BLACKJACK</em></h2><p>EUROPEAN-STYLE TABLE • DEALER STANDS ON SOFT 17</p></div><button data-bj-close>✕ CLOSE</button></header><div class="jj-bj-bank"><span>VIRTUAL CREDIT BALANCE <strong id="jj-bj-balance">$10,000.00</strong></span><span>TABLE BET <strong id="jj-bj-bet">$10.00</strong></span></div><div class="jj-bj-felt"><div class="jj-bj-hand"><label>DEALER <b id="jj-bj-dealer-score">—</b></label><div id="jj-bj-dealer-cards" class="jj-bj-cards"></div></div><div id="jj-bj-message" class="jj-bj-message">Place your wager and deal.</div><div class="jj-bj-hand"><label>PLAYER <b id="jj-bj-player-score">—</b></label><div id="jj-bj-player-cards" class="jj-bj-cards"></div></div></div><div class="jj-bj-controls"><button id="jj-bj-less">−</button><button id="jj-bj-more">+</button><button id="jj-bj-deal" class="primary">DEAL</button><button id="jj-bj-hit" disabled>HIT</button><button id="jj-bj-stand" disabled>STAND</button><button id="jj-bj-double" disabled>DOUBLE</button></div><p class="jj-bj-disclaimer">Demo table only. Virtual credits have no cash value. No split or insurance option in this prototype.</p></div>';document.body.appendChild(r);r.querySelectorAll("[data-bj-close]").forEach(x=>x.onclick=close);$("jj-bj-less").onclick=()=>{if(phase==="ready"){bet=Math.max(1,bet-1);sync();}};$("jj-bj-more").onclick=()=>{if(phase==="ready"){bet=Math.min(500,bet+1);sync();}};$("jj-bj-deal").onclick=start;$("jj-bj-hit").onclick=hit;$("jj-bj-stand").onclick=stand;$("jj-bj-double").onclick=doubleDown;document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!r.hidden)close();});}
function message(t){$("jj-bj-message").textContent=t;}
function render(hide=false){$("jj-bj-dealer-cards").innerHTML=dealer.map((c,i)=>card(c,hide&&i===1)).join("");$("jj-bj-player-cards").innerHTML=player.map(c=>card(c)).join("");$("jj-bj-player-score").textContent=player.length?score(player):"—";$("jj-bj-dealer-score").textContent=dealer.length?(hide?"?":score(dealer)):"—";}
function sync(){const w=window.JJ_WALLET;if(!w)return;$("jj-bj-balance").textContent=money(w.getBalance());$("jj-bj-bet").textContent=money(bet);$("jj-bj-deal").disabled=phase!=="ready"||w.getBalance()<bet;$("jj-bj-hit").disabled=phase!=="player";$("jj-bj-stand").disabled=phase!=="player";$("jj-bj-double").disabled=phase!=="player"||player.length!==2||w.getBalance()<bet;}
function open(){make();$("jj-blackjack").hidden=false;document.body.classList.add("jj-game-open");sync();}
function close(){$("jj-blackjack").hidden=true;document.body.classList.remove("jj-game-open");}
function start(){const w=window.JJ_WALLET;if(phase!=="ready"||!w||w.getBalance()<bet)return;freshDeck();player=[draw(),draw()];dealer=[draw(),draw()];w.balance-=bet;w.record("BET",-bet,"Midnight Blackjack wager");w.notify();phase="player";render(true);if(natural(player)||natural(dealer)){finishNatural();}sync();}
function hit(){if(phase!=="player")return;player.push(draw());render(true);if(score(player)>21)finish("BUST — dealer wins.");else if(score(player)===21)stand();sync();}
function stand(){if(phase!=="player")return;phase="dealer";while(score(dealer)<17)dealer.push(draw());render(false);const p=score(player),d=score(dealer);if(d>21||p>d)pay(bet*2,"YOU WIN — "+p+" beats "+d+".");else if(p===d)pay(bet,"PUSH — your wager is returned.");else finish("DEALER WINS — "+d+" to "+p+".");sync();}
function doubleDown(){const w=window.JJ_WALLET;if(phase!=="player"||player.length!==2||w.getBalance()<bet)return;w.balance-=bet;w.record("BET",-bet,"Blackjack double down");w.notify();bet*=2;player.push(draw());render(true);if(score(player)>21)finish("DOUBLE DOWN — BUST.");else stand();sync();}
function finishNatural(){render(false);if(natural(player)&&natural(dealer))pay(bet,"PUSH — both have blackjack.");else if(natural(player))pay(bet*2.5,"BLACKJACK! Paid 3:2.");else finish("Dealer blackjack.");sync();}
function pay(amount,text){const w=window.JJ_WALLET;if(amount>0){if(String(text).startsWith("PUSH")){w.balance+=amount;w.record("RETURN",amount,"Midnight Blackjack push return");w.notify();}else w.creditWin(amount,"Midnight Blackjack payout");}phase="ready";message(text);render(false);}
function finish(text){phase="ready";message(text);render(false);}
document.addEventListener("jj:launchGame",e=>{if(e.detail?.gameId==="midnight-blackjack")open();});
window.JJ_BLACKJACK={open,close};
})();