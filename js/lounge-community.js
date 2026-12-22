/* MIDNIGHT LOUNGE — PLAYER COMMUNITY TOOLS
   Virtual credits only. All transfers are server-authoritative when configured. */
(() => {
"use strict";
const $=s=>document.querySelector(s),money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
let selected=null,searchTimer=null,presenceTimer=null,pendingTip=null;
function status(message){const el=$("#jj-community-status");if(el)el.textContent=message;}
function render(){
 const main=$("#jj-main");if(!main)return;
 main.innerHTML='<div class="jj-page-top"><div><span>SOCIAL FLOOR • VIRTUAL CREDITS</span><h1><span class="jj-lounge-emblem" aria-hidden="true"></span>THE LOUNGE</h1></div><button class="jj-back-casino" data-section="casino">← GAMING FLOOR</button></div>'+
 '<section class="jj-feature-panel jj-community-intro"><span>THE SOCIAL FLOOR</span><h2>LOOK AFTER YOUR PEOPLE.</h2><p>Find a player, send a credit tip, or share a community rain drop. Transfers are processed by the lounge server and use virtual credits only.</p><div class="jj-community-connection" id="jj-community-connection">Checking lounge connection…</div></section>'+
 '<section class="jj-house-floor-card"><div class="jj-house-floor-copy"><span class="jj-panel-kicker">THE MIDNIGHT LOUNGE • AMBIENT FLOOR</span><h2>THE HOUSE REGULARS</h2><p>Meet the rotating cast of 100 fictional house characters who keep this demo floor feeling alive. Their activity is simulated and is never counted as real player presence, real wagers, wins or chat messages.</p><div class="jj-house-floor-meta"><strong>100</strong><span>SIMULATED CHARACTERS</span><i>NOT LIVE CUSTOMERS</i></div></div><div class="jj-house-floor-actions"><button type="button" class="jj-primary-action" data-drawer="chat" data-open-floor-activity>VIEW FLOOR ACTIVITY</button><small>Open the separate Floor Activity tab in the chat rail.</small></div></section>'+ 
 '<div class="jj-community-grid"><section class="jj-feature-panel jj-community-card"><span>PLAYER IDENTITY</span><h2>YOUR LOUNGE NAME</h2><p>Set the display name other players can find. Use 3–20 letters, numbers or underscores.</p><form id="jj-community-profile"><input id="jj-community-name" maxlength="20" minlength="3" pattern="[A-Za-z0-9_]{3,20}" placeholder="Your display name" required><button class="jj-primary-action" type="submit">SAVE DISPLAY NAME</button></form></section>'+
 '<section class="jj-feature-panel jj-community-card"><span>PLAYER TO PLAYER</span><h2>SEND A TIP</h2><p>Search by a public player display name, choose the recipient, then send virtual credits.</p><label for="jj-player-search">FIND A PLAYER</label><input id="jj-player-search" type="search" minlength="2" autocomplete="off" placeholder="Type at least 2 characters"><div id="jj-player-results" class="jj-player-results" aria-live="polite"></div><div id="jj-tip-selected" class="jj-tip-selected">No recipient selected.</div><label for="jj-tip-amount">TIP AMOUNT</label><input id="jj-tip-amount" type="number" min="0.01" max="1000000" step="0.01" inputmode="decimal" placeholder="Credits to send"><button id="jj-send-tip" class="jj-primary-action" type="button" disabled>SEND TIP</button></section>'+
 '<section class="jj-feature-panel jj-community-card"><span>SHARE THE GOOD VIBES</span><h2>MAKE IT RAIN</h2><p>Share a total amount evenly among currently active lounge players (seen by the server in the last five minutes). Any leftover cents stay in your balance.</p><label for="jj-rain-amount">TOTAL RAIN AMOUNT</label><input id="jj-rain-amount" type="number" min="0.01" max="1000000" step="0.01" inputmode="decimal" placeholder="Total credits"><label for="jj-rain-count">NUMBER OF RECIPIENTS</label><select id="jj-rain-count"><option value="5">5 players</option><option value="10" selected>10 players</option><option value="20">20 players</option><option value="50">Up to 50 players</option></select><button id="jj-send-rain" class="jj-primary-action" type="button">SHARE THE RAIN</button></section></div><p id="jj-community-status" class="jj-inline-status" role="status" aria-live="polite"></p><p class="jj-muted">Community transfers require the authenticated Cloudflare Worker, D1 migration 003, and an active player session. This screen never simulates a successful transfer.</p>';
 const name=$("#jj-community-name");
 try{const p=JSON.parse(localStorage.getItem("jj_local_profile")||"null");if(p?.username)name.value=p.username;}catch{}
 $("#jj-community-profile").addEventListener("submit",saveProfile);
 $("#jj-player-search").addEventListener("input",e=>{clearTimeout(searchTimer);selected=null;$("#jj-send-tip").disabled=true;$("#jj-tip-selected").textContent="No recipient selected.";const q=e.target.value.trim();if(q.length<2){$("#jj-player-results").replaceChildren();return;}searchTimer=setTimeout(()=>searchPlayers(q),250);});
 $("#jj-send-tip").addEventListener("click",sendTip);
 $("#jj-send-rain").addEventListener("click",sendRain);
 connect();
}
async function connect(){
 const el=$("#jj-community-connection");
 if(!window.JJ_API?.configured){el.textContent="LOCAL PREVIEW — server connection is not configured.";status("No credits were moved. Connect the authenticated lounge server to enable community transfers.");return;}
 try{await window.JJ_API.presence();const w=await window.JJ_API.wallet();el.textContent="CONNECTED • PLAY BALANCE "+money(w.credits);if(presenceTimer)clearInterval(presenceTimer);presenceTimer=setInterval(()=>window.JJ_API.presence().catch(()=>{}),60000);}
 catch(e){el.textContent="SERVER UNAVAILABLE • "+(e.message||"Sign-in required");status("Community actions are disabled until the server connection is available.");}
}
async function saveProfile(e){
 e.preventDefault();const name=$("#jj-community-name").value.trim(),button=e.target.querySelector("button");button.disabled=true;
 try{if(!window.JJ_API?.configured)throw Error("BACKEND_NOT_CONFIGURED");const r=await window.JJ_API.saveProfile(name);try{const p=JSON.parse(localStorage.getItem("jj_local_profile")||"{}");p.username=r.displayName;localStorage.setItem("jj_local_profile",JSON.stringify(p));}catch{}status("Your public lounge name is saved.");}
 catch(err){status("Name not saved: "+(err.message||"connection error"));}
 finally{button.disabled=false;}
}
async function searchPlayers(q){
 const box=$("#jj-player-results");if(!box)return;
 try{if(!window.JJ_API?.configured)throw Error("BACKEND_NOT_CONFIGURED");const r=await window.JJ_API.players(q);box.replaceChildren();if(!r.players?.length){box.textContent="No matching players found. Players must have saved a lounge display name.";return;}
 r.players.forEach(p=>{const b=document.createElement("button");b.type="button";b.className="jj-player-result";b.textContent=p.display_name+(p.vip_tier&&p.vip_tier!=="member"?" · "+p.vip_tier.toUpperCase():"");b.addEventListener("click",()=>{selected=p;$("#jj-tip-selected").textContent="Selected: "+p.display_name;$("#jj-send-tip").disabled=false;box.replaceChildren();});box.appendChild(b);});}
 catch(e){box.textContent="Player search unavailable: "+(e.message||"connection error");}
}
async function sendTip(){
 const amount=Number($("#jj-tip-amount").value),button=$("#jj-send-tip");if(!selected||!Number.isFinite(amount)||amount<=0){status("Choose a player and enter a valid tip amount.");return;}
 const cents=Math.round(amount*100),signature=selected.id+"|"+cents;
 if(!confirm("Send "+money(cents/100)+" in virtual credits to "+selected.display_name+"?"))return;
 if(!pendingTip||pendingTip.signature!==signature){const bytes=new Uint8Array(18);crypto.getRandomValues(bytes);pendingTip={signature,key:Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("")};}
 button.disabled=true;
 try{const r=await window.JJ_API.tip(selected.id,cents/100,pendingTip.key);status("Tip sent: "+money(r.amount)+" to "+selected.display_name+(r.replayed?" (confirmed retry).":"."));pendingTip=null;$("#jj-tip-amount").value="";selected=null;$("#jj-tip-selected").textContent="No recipient selected.";$("#jj-player-search").value="";window.dispatchEvent(new CustomEvent("jj:communityRefresh"));}
 catch(e){status("Tip not sent: "+(e.message||"connection error")+". Retry the same tip to safely check its result.");}
 finally{button.disabled=false;}
}
let pendingRain=null;
async function sendRain(){
 const amount=Number($("#jj-rain-amount").value),recipients=Number($("#jj-rain-count").value),button=$("#jj-send-rain");
 if(!Number.isFinite(amount)||amount<=0){status("Enter a valid total rain amount.");return;}
 const cents=Math.round(amount*100),signature=cents+"|"+recipients;
 if(!confirm("Share up to "+money(cents/100)+" among "+recipients+" active players? Only credits distributed will be charged."))return;
 if(!pendingRain||pendingRain.signature!==signature){const bytes=new Uint8Array(18);crypto.getRandomValues(bytes);pendingRain={signature,key:Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("")};}
 button.disabled=true;
 try{const r=await window.JJ_API.rain(cents/100,recipients,pendingRain.key);status("Rain shared: "+money(r.total)+" distributed to "+r.recipients+" players ("+money(r.each)+" each)."+(r.retained? " "+money(r.retained)+" stayed in your balance.":"")+(r.replayed?" Confirmed original transfer.":""));pendingRain=null;$("#jj-rain-amount").value="";window.dispatchEvent(new CustomEvent("jj:communityRefresh"));}
 catch(e){status("Rain not confirmed: "+(e.message||"connection error")+". Retry the same amount to safely check the original transfer.");}
 finally{button.disabled=false;}
}
window.JJ_COMMUNITY={render,refresh:connect};
})();
