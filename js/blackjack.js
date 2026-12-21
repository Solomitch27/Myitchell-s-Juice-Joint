/* MIDNIGHT BLACKJACK — solo and 1–4 seat same-device pass-and-play prototype.
 * Shared-browser demo only. Remote multiplayer and secure dealing require server authority.
 */
(()=>{"use strict";
const $=s=>document.querySelector(s),fmt=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
let modal=null,shoe=[],players=[],dealer=[],bet=10,active=false,turn=0,dealerDone=false;
const suits=["♠","♥","♦","♣"],faces=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
function rnd(n){const b=new Uint32Array(1),lim=0x100000000-(0x100000000%n);let x;do{window.crypto.getRandomValues(b);x=b[0]}while(x>=lim);return x%n}
function fresh(){shoe=[];for(let d=0;d<6;d++)for(const s of suits)for(const f of faces)shoe.push({f,s});for(let i=shoe.length-1;i>0;i--){const j=rnd(i+1);[shoe[i],shoe[j]]=[shoe[j],shoe[i]]}}
function take(){if(!shoe.length)fresh();return shoe.pop()}
function score(cards){let n=0,a=0;for(const c of cards){if(c.f==="A"){n+=11;a++}else n+=["K","Q","J"].includes(c.f)?10:Number(c.f)}while(n>21&&a){n-=10;a--}return n}
function natural(cards){return cards.length===2&&score(cards)===21}
function card(c){return '<span class="jj-playing-card '+("♥♦".includes(c.s)?"red":"")+'"><b>'+c.f+'</b><i>'+c.s+'</i></span>'}
function current(){return players[turn]}
function say(t){const n=$("#jj-bj-dealer-line");if(n)n.textContent="“"+t+"”"}
function show(){
 const d=$("#jj-bj-dealer");if(d)d.innerHTML=dealer.map((c,i)=>active&&i===1?'<span class="jj-playing-card back">?</span>':card(c)).join("");
 const ds=$("#jj-bj-dealer-score");if(ds)ds.textContent=active?"?":score(dealer);
 const row=$("#jj-bj-seat-row");if(row)row.innerHTML=players.map((p,i)=>'<div class="jj-seat '+(i===turn&&active?"active":"")+' '+(p.status==="BUST"?"bust":"")+'"><b>SEAT '+(i+1)+' · '+p.name+'</b><span>'+(i===turn&&active?"YOUR TURN":p.status)+'</span><strong>'+score(p.hand)+'</strong><div class="jj-card-row">'+p.hand.map(card).join("")+'</div><small>WAGER '+fmt(p.wager)+' · '+(p.result||"")+'</small></div>').join("");
 const playing=active&&current()?.status==="PLAYING";
 ["#jj-bj-hit","#jj-bj-stand"].forEach(s=>{if($(s))$(s).disabled=!playing});
 if($("#jj-bj-double"))$("#jj-bj-double").disabled=!playing||current()?.hand.length!==2;
 if($("#jj-bj-deal"))$("#jj-bj-deal").disabled=active;
 if($("#jj-bj-player-count"))$("#jj-bj-player-count").disabled=active;
 if($("#jj-bj-turn-label"))$("#jj-bj-turn-label").textContent=active?"PLAYER "+(turn+1)+" OF "+players.length:"TABLE READY";
}
function finishRound(){
 active=false;dealerDone=true;const d=score(dealer),dn=natural(dealer);let summary=[];
 players.forEach((p,i)=>{const s=score(p.hand);let pay=0,msg="";
 if(s>21){msg="BUST"}
 else if(natural(p.hand)){if(dn){pay=p.wager;msg="PUSH"}else{pay=p.wager*2.5;msg="BLACKJACK"}}
 else if(dn){msg="DEALER BLACKJACK"}
 else if(d>21||s>d){pay=p.wager*2;msg="WIN"}
 else if(s===d){pay=p.wager;msg="PUSH"}
 else msg="DEALER WINS";
 p.result=msg;p.status=msg;
 if(pay>0)window.JJ_WALLET?.settle(pay,"Blackjack · Seat "+(i+1)+" · "+msg);
 summary.push("Seat "+(i+1)+": "+msg+(pay?" ("+fmt(pay)+")":""));
 });
 $("#jj-bj-result").textContent=summary.join("  •  ");say(dn?"Dealer checks the blackjack.":d>21?"Dealer busts. Congratulations, table.": "The hand is settled. Nice and easy.");show();
}
function nextTurn(){
 let i=turn+1;while(i<players.length&&players[i].status!=="PLAYING")i++;
 if(i<players.length){turn=i;say("Seat "+(i+1)+", you're up. Make it count.");show()}
 else{say("All player hands are in. Dealer is turning over the hole card.");while(score(dealer)<17)dealer.push(take());finishRound()}
}
function deal(){
 const count=Number($("#jj-bj-player-count")?.value||1);bet=Number($("#jj-bj-bet")?.value);
 if(!Number.isInteger(count)||count<1||count>4||!Number.isFinite(bet)||bet<1||bet>5000||Math.round(bet*100)!==bet*100){$("#jj-bj-result").textContent="Choose 1–4 seats and a wager from 1 to 5,000 credits.";return}
 players=[];for(let i=0;i<count;i++){if(!window.JJ_WALLET?.placeBet(bet)){if(!players.length){$("#jj-bj-result").textContent="Not enough play balance for the first seat.";return}break}players.push({name:i===0?"YOU":"GUEST "+(i+1),hand:[],wager:bet,status:"PLAYING",result:""})}
 if(!players.length)return;if(players.length<count)$("#jj-bj-result").textContent="Balance only covered "+players.length+" seat(s).";
 if(shoe.length<52)fresh();dealer=[take(),take()];players.forEach(p=>{p.hand=[take(),take()];if(natural(p.hand))p.status="BLACKJACK"});
 active=true;dealerDone=false;turn=0;while(turn<players.length&&players[turn].status!=="PLAYING")turn++;
 if(turn>=players.length){while(score(dealer)<17)dealer.push(take());finishRound()}else{say("Cards are out. Seat one, the table is yours.");$("#jj-bj-result").textContent="Pass the device to the active player. All cards are visible in this shared-browser demo."}
 show();
}
function hit(){if(!active||current()?.status!=="PLAYING")return;current().hand.push(take());if(score(current().hand)>21){current().status="BUST";current().result="BUST";say("Oof. That's a bust.");nextTurn()}else show()}
function stand(){if(!active||current()?.status!=="PLAYING")return;current().status="STAND";current().result="STAND";say("Standing. Passing the action.");nextTurn()}
function double(){const p=current();if(!active||p?.status!=="PLAYING"||p.hand.length!==2)return;if(!window.JJ_WALLET?.placeBet(p.wager)){$("#jj-bj-result").textContent="Not enough balance to double this seat.";return}p.wager*=2;p.hand.push(take());p.status=score(p.hand)>21?"BUST":"STAND";p.result=p.status;nextTurn()}
function open(){if(!modal){modal=document.createElement("div");modal.className="jj-game-modal";modal.id="jj-bj-modal";modal.innerHTML='<section class="jj-game-dialog jj-bj-dialog" role="dialog" aria-modal="true"><header class="jj-game-dialog-head"><div><small>THE MIDNIGHT TABLES</small><h2>MIDNIGHT BLACKJACK</h2></div><button class="jj-modal-close" data-bj-close aria-label="Close blackjack">×</button></header><div class="jj-bj-table"><div class="jj-dealer-stage"><div class="jj-dealer-avatar" aria-hidden="true"><span>♠</span></div><div class="jj-dealer-copy"><b>DEALER JACK</b><small>THE MIDNIGHT DEALER · SIX-DECK SHOE</small><p id="jj-bj-dealer-line">“Evening. Let’s see what the cards have planned.”</p></div><div class="jj-dealer-hand"><small>DEALER · <span id="jj-bj-dealer-score">—</span></small><div id="jj-bj-dealer" class="jj-card-row"></div></div></div><div class="jj-bj-table-status"><span id="jj-bj-turn-label">TABLE READY</span><span>FOUR-SEAT PASS-AND-PLAY DEMO</span></div><div class="jj-seat-row" id="jj-bj-seat-row"><div class="jj-seat active"><b>SEAT 1 · YOU</b><span>READY TO PLAY</span></div><div class="jj-seat"><b>SEAT 2</b><span>GUEST SEAT</span></div><div class="jj-seat"><b>SEAT 3</b><span>GUEST SEAT</span></div><div class="jj-seat"><b>SEAT 4</b><span>GUEST SEAT</span></div></div></div><div class="jj-table-controls"><label>PLAYERS <select id="jj-bj-player-count"><option value="1">1 · SOLO</option><option value="2">2 PLAYERS</option><option value="3">3 PLAYERS</option><option value="4">4 PLAYERS</option></select></label><label>WAGER PER SEAT <input id="jj-bj-bet" type="number" min="1" max="5000" value="10"></label><button id="jj-bj-deal" class="jj-button">DEAL TABLE</button><button id="jj-bj-hit" class="jj-button" disabled>HIT</button><button id="jj-bj-stand" class="jj-button" disabled>STAND</button><button id="jj-bj-double" class="jj-button" disabled>DOUBLE</button></div><div id="jj-bj-result" class="jj-keno-result">Dealer stands on 17. Blackjack pays 3:2. No split or insurance. All seats share this browser and balance.</div><footer class="jj-keno-footer">Six decks • Browser shuffle • Same-device pass-and-play only • Virtual credits</footer><button type="button" data-help-topic="blackjack" class="jj-bj-help">ⓘ TABLE RULES & MULTIPLAYER INFO</button></section>';document.body.append(modal);modal.addEventListener("click",e=>{if(e.target===modal||e.target.closest("[data-bj-close]"))modal.hidden=true;if(e.target.closest("#jj-bj-deal"))deal();if(e.target.closest("#jj-bj-hit"))hit();if(e.target.closest("#jj-bj-stand"))stand();if(e.target.closest("#jj-bj-double"))double()})}modal.hidden=false;show()}
window.JJ_BLACKJACK={open,deal,hit,stand,double,score};
})();