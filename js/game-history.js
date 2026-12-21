/* MIDNIGHT LOUNGE — LOCAL SESSION HISTORY + SEED AUDIT DEMO
 * This browser-only journal is not a provably-fair system. Game RNGs are not
 * yet wired to this seed. Production fairness requires server-side secrets,
 * signed round records, and independent verification.
 */
(()=>{"use strict";
const STORE="jj_history_v1",SEEDS="jj_seed_audit_v1",SEED="jj_demo_seed_v1",TOTAL="jj_total_wagers_v1";
const safe=(s)=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||"null")??d}catch(_){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
const randomHex=n=>{const a=new Uint8Array(n);if(crypto?.getRandomValues)crypto.getRandomValues(a);else for(let i=0;i<n;i++)a[i]=Math.random()*256;return [...a].map(x=>x.toString(16).padStart(2,"0")).join("")};
async function digest(s){if(!crypto?.subtle)return "SHA-256 unavailable in this browser";const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
let rounds=read(STORE,[]),seeds=read(SEEDS,[]),activeGame="Casino",totalWagers=Number(read(TOTAL,0))||0;
let seed=read(SEED,null);
if(!seed){seed={value:randomHex(32),client:"midnight-lounge-demo",nonce:0,created:new Date().toISOString()};save(SEED,seed)}
const persist=()=>{rounds=rounds.slice(0,300);seeds=seeds.slice(0,30);save(STORE,rounds);save(SEEDS,seeds);document.dispatchEvent(new CustomEvent("jj:historyUpdate"))};
const api={
setGame(name){activeGame=String(name||"Casino")},
recordWager(amount,note){rounds.unshift({kind:"WAGER",game:activeGame,amount:Number(amount)||0,note:String(note||"Wager"),date:new Date().toISOString(),nonce:seed.nonce});seed.nonce++;totalWagers++;save(TOTAL,totalWagers);save(SEED,seed);persist()},
recordWin(amount,note){if(!(Number(amount)>0))return;rounds.unshift({kind:"WIN",game:activeGame,amount:Number(amount),note:String(note||"Payout"),date:new Date().toISOString(),nonce:Math.max(0,seed.nonce-1)});persist()},
getRecentWins(){return rounds.filter(x=>x.kind==="WIN").slice(0,50)},
getRounds(){return rounds.slice(0,100)},
async getCommitment(){return digest(seed.value)},
async rotateSeed(){const old={commitment:await digest(seed.value),revealedSeed:seed.value,client:seed.client,rounds:seed.nonce,rotated:new Date().toISOString()};seeds.unshift(old);seed={value:randomHex(32),client:"midnight-lounge-demo",nonce:0,created:new Date().toISOString()};save(SEED,seed);persist();return old},
renderWins(){const wins=this.getRecentWins(),total=wins.reduce((s,x)=>s+x.amount,0);return '<div class="jj-audit-head"><div><span class="jj-audit-kicker">YOUR SESSION TAPE</span><h2>RECENT WINS</h2><p>Every recorded virtual-credit payout, newest first.</p></div><div class="jj-audit-stat"><small>RECORDED PAYOUTS</small><strong>'+wins.length+'</strong><small>TOTAL '+money(total)+'</small></div></div><div class="jj-audit-table-wrap"><table class="jj-audit-table"><thead><tr><th>GAME</th><th>RESULT</th><th>TIME</th><th>SEED NONCE</th></tr></thead><tbody>'+ (wins.map(x=>'<tr><td>'+safe(x.game)+'</td><td class="jj-win-amount">+'+money(x.amount)+'</td><td>'+new Date(x.date).toLocaleString()+'</td><td>#'+x.nonce+'</td></tr>').join("")||'<tr><td colspan="4" class="jj-empty">No wins recorded yet. Your next payout will appear here.</td></tr>')+'</tbody></table></div><p class="jj-audit-note">History is saved in this browser only. Clearing browser storage or changing devices can remove it.</p>'},
async renderFairness(){const hash=await this.getCommitment();return '<div class="jj-audit-head"><div><span class="jj-audit-kicker">TRANSPARENCY DESK</span><h2>FAIRNESS LAB</h2><p>Seed rotation journal and round-counter continuity.</p></div><div class="jj-audit-stat"><small>CURRENT NONCE</small><strong>#'+seed.nonce+'</strong><small>LOCAL DEMO</small></div></div><section class="jj-seed-card"><div class="jj-seed-label">CURRENT SEED COMMITMENT · SHA-256</div><code>'+safe(hash)+'</code><div class="jj-seed-meta">Client label: '+safe(seed.client)+' · Started: '+new Date(seed.created).toLocaleString()+'</div><button class="jj-button" data-seed-rotate>ROTATE & REVEAL DEMO SEED</button></section><section class="jj-seed-card"><h3>WHAT IF I HADN’T RESET?</h3><p>Your current seed has recorded <b>'+seed.nonce+'</b> wager nonce(s). Rotating it starts a new nonce at zero. The previous seed commitment and reveal are archived below so the demo can show the sequence rather than silently overwrite it.</p><p class="jj-audit-note">This records the nonce path only. It cannot reconstruct alternate game outcomes or tell you what a result would have been: current game engines do not consume this seed. That requires a server-authoritative provably-fair engine.</p></section><h3 class="jj-audit-section-title">PREVIOUS SEED REVEALS</h3>'+ (seeds.map((x,i)=>'<section class="jj-seed-card"><div class="jj-seed-label">ROTATION '+(seeds.length-i)+' · '+new Date(x.rotated).toLocaleString()+'</div><code>'+safe(x.commitment)+'</code><details><summary>Reveal previous demo seed</summary><code>'+safe(x.revealedSeed)+'</code></details><p class="jj-audit-note">Nonce count before rotation: '+x.rounds+' · If uninterrupted, next nonce would have been #'+x.rounds+'</p></section>').join("")||'<p class="jj-empty">No seed rotations yet.</p>')+'<p class="jj-audit-warning">DEVELOPMENT DEMO — NOT PROVABLY FAIR. Seed is browser-local, not secret from the player, and not connected to game outcomes.</p>'}
};
window.JJ_HISTORY=api;
document.addEventListener("click",async e=>{if(e.target.closest("[data-seed-rotate]")){const ok=confirm("Rotate the local demo seed and archive its reveal?");if(ok){await api.rotateSeed();api.renderFairness().then(h=>{const v=document.querySelector("#jj-route-view");if(v&&location) v.innerHTML=h})}}});
})();
