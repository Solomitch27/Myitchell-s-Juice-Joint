/* PITBOSS 27 CONTROL DECK
   Host/mod and stream-event controls are browser-local preview tools.
   Never use this client-side PIN gate as production authorization.
*/
(() => {
 "use strict";
 const KEY="jj_stream_events_v1",ROLE="jj_pitboss_role";
 const $=s=>document.querySelector(s),read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(d));}catch{return d;}};
 const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
 const user=()=>{try{return JSON.parse(localStorage.getItem("jj_local_profile")||"null")?.username||"LOCAL PLAYER";}catch{return "LOCAL PLAYER";}};
 const role=()=>{try{return sessionStorage.getItem(ROLE)||"";}catch{return "";}};
 const events=()=>read(KEY,{code:null,rain:null,bounty:null,raffle:null,history:[]});
 const save=e=>write(KEY,e);
 const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function badge(){const r=role();return r?{text:r==="host"?"HOST":"MOD",cls:r==="host"?"host":"mod"}:null;}
 function markup(){
  return '<section class="jj-feature-panel jj-pitboss-deck" id="jj-pitboss-deck"><div class="jj-section-heading"><div><span>RESTRICTED CONTROL DECK</span><h2>PITBOSS 27 · STREAM EVENTS</h2></div><span id="jj-deck-role" class="jj-deck-role">LOCKED</span></div><div id="jj-deck-gate"><p>Connected Host/Mod accounts are verified by the server. Local preview PINs work only while the backend is not configured.</p><div class="jj-deck-login"><label>HOST PIN<input id="jj-host-pin" type="password" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="Host PIN"></label><button type="button" id="jj-host-unlock">UNLOCK HOST</button></div><div class="jj-deck-login"><label>MOD PIN<input id="jj-mod-pin" type="password" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="Mod PIN"></label><button type="button" id="jj-mod-unlock">UNLOCK MOD</button></div><p id="jj-deck-status" role="status">Server role verification required when connected. Local preview only when offline.</p></div><div id="jj-deck-workspace" hidden><nav class="jj-deck-tabs"><button type="button" data-deck-tab="events" class="active">STREAM EVENTS</button><button type="button" data-deck-tab="host" data-host-only hidden>HOST CONTROLS</button><button type="button" id="jj-deck-lock">LOCK DECK</button></nav><div id="jj-deck-events"><div class="jj-event-tools"><article><span>SECRET CODE DROP</span><h3>LAUNCH A PROMO CODE</h3><label>Credit amount<select id="jj-code-preset"><option value="1000">$1,000</option><option value="10000">$10,000</option><option value="25000">$25,000</option><option value="custom">Custom amount</option></select></label><label id="jj-code-custom-wrap" hidden>Custom credits<input id="jj-code-custom" type="number" min="1" max="1000000" value="5000"></label><label>Maximum claims<select id="jj-code-max"><option value="10">First 10 players</option><option value="25">First 25 players</option><option value="custom">Custom limit</option></select></label><label id="jj-code-max-wrap" hidden>Custom claim limit<input id="jj-code-max-custom" type="number" min="1" max="500" value="10"></label><label>Expires in minutes<input id="jj-code-expiry" type="number" min="1" max="1440" value="30"></label><label class="jj-deck-check"><input id="jj-code-reveal" type="checkbox"> Reveal code in the chat announcement</label><button type="button" id="jj-code-launch">LAUNCH CODE DROP</button><p id="jj-code-result" role="status"></p></article><article><span>COMMUNITY RAIN</span><h3>TRIGGER MAKE IT RAIN</h3><label>Credits per viewer<input id="jj-rain-amount" type="number" min="1" max="100000" value="1000"></label><p>60-second claim window. One claim per local player profile.</p><button type="button" id="jj-rain-launch">TRIGGER MAKE IT RAIN</button><p id="jj-rain-result" role="status"></p></article><article><span>STREAM BOUNTY</span><h3>POST A MULTIPLIER CHALLENGE</h3><label>Challenge title<input id="jj-bounty-title" maxlength="90" value="First to hit the target wins"></label><label>Game<input id="jj-bounty-game" maxlength="60" value="Bio Hazard 1000"></label><label>Target multiplier<input id="jj-bounty-mult" type="number" min="1" max="15000" value="250"></label><label>Virtual credit reward<input id="jj-bounty-reward" type="number" min="1" max="1000000" value="50000"></label><label>Winner Gamer Tag<input id="jj-bounty-winner" maxlength="20" placeholder="Enter verified winner tag to award"></label><button type="button" id="jj-bounty-post">POST BOUNTY</button><button type="button" id="jj-bounty-award" class="secondary">AWARD WINNER</button><p id="jj-bounty-result" role="status"></p></article><article><span>GOLDEN TICKET</span><h3>RAFFLE DRAW</h3><p class="jj-raffle-ticket-readout">Your local tickets: <strong id="jj-local-tickets">0</strong> · 1 ticket per $1,000 lifetime wagered.</p><label>Virtual credit prize<input id="jj-raffle-prize" type="number" min="1" max="1000000" value="25000"></label><label>Entry list (optional)<textarea id="jj-raffle-entries" rows="3" placeholder="GamerTag: tickets, one per line"></textarea></label><div class="jj-raffle-wheel" id="jj-raffle-wheel">GOLDEN TICKET</div><button type="button" id="jj-raffle-draw">PULL RAFFLE WINNER</button><p id="jj-raffle-result" role="status"></p></article></div></div><div id="jj-deck-host" hidden><article class="jj-host-settings"><span>HOST ONLY</span><h3>TRUSTED MOD ACCESS</h3><p>Set or rotate the browser-local Mod PIN. Offline preview default is 27420.</p><label>New Mod PIN<input id="jj-mod-pin-new" type="password" inputmode="numeric" minlength="4" maxlength="12" placeholder="4–12 digits"></label><button type="button" id="jj-mod-pin-save">SAVE / ROTATE MOD PIN</button><p id="jj-mod-pin-status" role="status"></p><p class="jj-deck-warning">When connected, the server stream_roles table verifies Host/Mod access. Browser PINs are only an offline preview and never authorize server actions.</p><p>Host-only RTP and economy override controls are not present in the current PitBoss build, so this deck does not invent or expose controls that are not implemented.</p></article></div></div></section>';
 }
 function mountDeck(){
  const session=$(".jj-pitboss-session");if(!session||$("#jj-pitboss-deck"))return;
  session.insertAdjacentHTML("afterend",markup());wireDeck();refreshTicketCount();
 }
 async function unlock(which){
  const host=which==="host",pin=$("#jj-"+which+"-pin")?.value||"";
  let modPin="27420";try{modPin=localStorage.getItem("jj_mod_pin")||"27420";}catch{}
  if(window.JJ_API?.configured){
   try{const access=await window.JJ_API.streamAccess(),serverRole=String(access.role||"");if(serverRole!==which){const s=$("#jj-deck-status");if(s)s.textContent=serverRole?"Your server role is "+serverRole.toUpperCase()+", not "+which.toUpperCase()+".":"This Gamer Tag has no Host/Mod server role.";return;} }
   catch(e){const s=$("#jj-deck-status");if(s)s.textContent="Server role check failed: "+(e.message||"connection error");return;}
  }else if((host&&pin!=="42027")||(!host&&pin!==modPin)){const s=$("#jj-deck-status");if(s)s.textContent="PIN not accepted.";return;}
  try{sessionStorage.setItem(ROLE,which);}catch{}
  $("#jj-deck-gate").hidden=true;$("#jj-deck-workspace").hidden=false;
  $("#jj-deck-role").textContent=host?"[HOST]":"[MOD]";$("#jj-deck-role").dataset.role=which;
  const hostTab=$("[data-host-only]");if(hostTab)hostTab.hidden=!host;
  showTab("events");refreshTicketCount();renderChatEvents();
  document.dispatchEvent(new CustomEvent("jj:roleChange",{detail:{role:which}}));
 }
 function lock(){try{sessionStorage.removeItem(ROLE);}catch{}if($("#jj-deck-gate"))$("#jj-deck-gate").hidden=false;if($("#jj-deck-workspace"))$("#jj-deck-workspace").hidden=true;if($("#jj-deck-role"))$("#jj-deck-role").textContent="LOCKED";document.dispatchEvent(new CustomEvent("jj:roleChange",{detail:{role:""}}));}
 function showTab(tab){if(tab==="host"&&role()!=="host")return;$("#jj-deck-events").hidden=tab!=="events";$("#jj-deck-host").hidden=tab!=="host";document.querySelectorAll("[data-deck-tab]").forEach(b=>b.classList.toggle("active",b.dataset.deckTab===tab));}
 function status(id,msg){const el=$("#"+id);if(el)el.textContent=msg;}
 function canRunEvents(){return role()==="host"||role()==="mod";}
 function requireEvents(id){if(canRunEvents())return true;status(id,"Unlock Host or Mod access first.");return false;}
 function currentEvent(){return events();}
 function history(e,type,detail){e.history=[{type,detail,at:Date.now()},...(e.history||[])].slice(0,30);save(e);}
 function announcement(title,body,kind,button){const feed=$("#jj-live-chat");if(!feed)return;const box=document.createElement("article");box.className="jj-stream-banner "+kind;const tag=document.createElement("small"),h=document.createElement("strong"),p=document.createElement("p");tag.className="jj-stream-local-tag";tag.textContent=window.JJ_API?.configured?"SERVER EVENT":"LOCAL PREVIEW · THIS BROWSER";h.textContent=title;p.textContent=body;box.append(tag,h,p);if(button)box.append(button);feed.prepend(box);}
 function renderChatEvents(){
  const feed=$("#jj-live-chat");if(!feed)return;
  document.querySelectorAll(".jj-stream-banner").forEach(n=>n.remove());
  const e=events(),now=Date.now();
  if(e.code&&e.code.expiresAt>now&&e.code.claims.length<e.code.maxClaims){const b=document.createElement("button");b.type="button";b.textContent="REDEEM CODE";b.addEventListener("click",()=>openRedeem());announcement("✦ SECRET CODE DROP",e.code.amount.toLocaleString()+" virtual credits · first "+e.code.maxClaims+" claims · "+(e.code.reveal?"CODE "+e.code.code:"use /claim CODE"), "gold",b);}
  if(e.rain&&e.rain.expiresAt>now){const b=document.createElement("button");b.type="button";b.textContent="+ CREDITS RAIN DROP · CLAIM";b.addEventListener("click",claimRain);announcement("☔ MAKE IT RAIN", "Claim "+money(e.rain.amount)+" before the window closes.","rain",b);const p=$(".jj-stream-banner.rain p");if(p){const timer=document.createElement("strong");timer.id="jj-rain-countdown";timer.className="jj-rain-countdown";p.append(" · ",timer);}}
  const side=$("#jj-sidebar");if(side){let timer=$("#jj-rain-sidebar-timer");if(e.rain&&e.rain.expiresAt>now){if(!timer){timer=document.createElement("div");timer.id="jj-rain-sidebar-timer";timer.className="jj-rain-sidebar-timer";side.prepend(timer);}timer.hidden=false;timer.textContent="COMMUNITY RAIN · "+Math.max(0,Math.ceil((e.rain.expiresAt-now)/1000))+"s";}else if(timer)timer.hidden=true;}
  if(e.bounty&&e.bounty.status==="active"){announcement("⚡ LIVE STREAM BOUNTY",e.bounty.title+" · "+e.bounty.game+" · "+e.bounty.multiplier+"× · "+money(e.bounty.reward)+" virtual credits · Winner: "+(e.bounty.winner||"not yet awarded"),"bounty");}
 }
 async function refreshServerEvents(){
  if(!window.JJ_API?.configured||!identity())return;
  const feed=$("#jj-live-chat");if(!feed)return;
  try{
   const data=await window.JJ_API.events();feed.querySelectorAll(".jj-server-stream-banner").forEach(n=>n.remove());
   (data.codes||[]).forEach(d=>{const box=document.createElement("article");box.className="jj-stream-banner gold jj-server-stream-banner";const h=document.createElement("strong"),p=document.createElement("p"),b=document.createElement("button");h.textContent="✦ SECRET STREAM CODE DROP";p.textContent=money(d.amount)+" virtual credits · "+Math.max(0,d.max_claims-d.claims)+" claims remaining"+(d.revealed_code?" · CODE "+d.revealed_code:"");b.type="button";b.textContent="REDEEM CODE";b.onclick=()=>openRedeem();box.append(h,p,b);feed.prepend(box);});
   if(data.rain){const box=document.createElement("article");box.className="jj-stream-banner rain jj-server-stream-banner";const h=document.createElement("strong"),p=document.createElement("p"),b=document.createElement("button");h.textContent="☔ MAKE IT RAIN";p.textContent=money(data.rain.amount)+" virtual credits · "+Math.max(0,Math.ceil((data.rain.expires_at-Date.now())/1000))+" seconds remaining";b.type="button";b.textContent="+ CREDITS RAIN DROP · CLAIM";b.onclick=claimRain;box.append(h,p,b);feed.prepend(box);}
   (data.bounties||[]).forEach(x=>{const box=document.createElement("article");box.className="jj-stream-banner bounty jj-server-stream-banner";const h=document.createElement("strong"),p=document.createElement("p");h.textContent="⚡ LIVE STREAM BOUNTY";p.textContent=x.title+" · "+x.game_id+" · "+x.target_multiplier+"× · "+money(x.reward)+" virtual credits";box.append(h,p);feed.prepend(box);});
  }catch(e){}
 }
 function openRedeem(){const input=$("#jj-stream-redeem-code");if(input)input.focus();}
 function identity(){return user().trim().toLowerCase();}
 async function claimCode(raw){
  const code=String(raw||"").trim().toUpperCase();
  if(window.JJ_API?.configured){try{const r=await window.JJ_API.claimStreamCode(code);return "CODE CLAIMED · "+money(r.amount)+" shared credits added to your account.";}catch(e){return "CODE NOT CLAIMED · "+(e.message||"server unavailable");}}
  const e=events(),d=e.code,who=identity();
  if(!d||d.code!==code||d.expiresAt<=Date.now()||d.claims.length>=d.maxClaims)return "That code is expired, unavailable, or fully claimed.";
  if(d.claims.includes(who))return "This player profile already claimed this drop.";
  d.claims.push(who);save(e);window.JJ_WALLET?.demoAdd?.(d.amount);renderChatEvents();return "LOCAL PREVIEW · "+money(d.amount)+" credits added to this browser.";
 }
 async function claimRain(){
  if(window.JJ_API?.configured){try{const r=await window.JJ_API.claimRainDrop();status("jj-stream-claim-status","RAIN CLAIMED · "+money(r.amount)+" shared credits added to your account.");return;}catch(e){status("jj-stream-claim-status","RAIN NOT CLAIMED · "+(e.message||"server unavailable"));return;}}
  const e=events(),r=e.rain,who=identity();
  if(!r||r.expiresAt<=Date.now())return status("jj-stream-claim-status","Rain window has closed.");
  if(r.claims.includes(who))return status("jj-stream-claim-status","You already claimed this rain drop.");
  r.claims.push(who);save(e);window.JJ_WALLET?.demoAdd?.(r.amount);status("jj-stream-claim-status","LOCAL PREVIEW · "+money(r.amount)+" credits added to this browser.");renderChatEvents();
 }
 function refreshTicketCount(){let raw=null;try{raw=localStorage.getItem("jj_raffle_ticket_total");if(raw===null){raw=String(Math.floor((window.JJ_WALLET?.getTotalWagered?.()||0)/1000));localStorage.setItem("jj_raffle_ticket_total",raw);}}catch{raw="0";}const n=Math.max(0,Number(raw)||0);if($("#jj-local-tickets"))$("#jj-local-tickets").textContent=String(n);}
 function wireDeck(){
  $("#jj-host-unlock").onclick=()=>unlock("host");$("#jj-mod-unlock").onclick=()=>unlock("mod");$("#jj-deck-lock").onclick=lock;
  document.querySelectorAll("[data-deck-tab]").forEach(b=>b.onclick=()=>showTab(b.dataset.deckTab));
  $("#jj-code-preset").onchange=e=>$("#jj-code-custom-wrap").hidden=e.target.value!=="custom";
  $("#jj-code-max").onchange=e=>$("#jj-code-max-wrap").hidden=e.target.value!=="custom";
  $("#jj-code-launch").onclick=()=>{
   if(!requireEvents("jj-code-result"))return;const preset=$("#jj-code-preset").value,amount=preset==="custom"?Number($("#jj-code-custom").value):Number(preset),maxSel=$("#jj-code-max").value,maxClaims=maxSel==="custom"?Number($("#jj-code-max-custom").value):Number(maxSel),mins=Number($("#jj-code-expiry").value);
   if(!Number.isFinite(amount)||amount<=0||amount>1e6||!Number.isInteger(maxClaims)||maxClaims<1||maxClaims>500||!Number.isFinite(mins)||mins<1||mins>1440)return status("jj-code-result","Check amount, claim limit and expiry.");
   if(window.JJ_API?.configured){window.JJ_API.createCodeDrop(amount,maxClaims,mins,$("#jj-code-reveal").checked).then(r=>{const e=events();e.code={code:r.code,amount,maxClaims,expiresAt:Date.now()+mins*60000,claims:[],reveal:$("#jj-code-reveal").checked,server:true};save(e);status("jj-code-result","SHARED DROP LIVE · "+r.code);refreshServerEvents();}).catch(err=>status("jj-code-result","SERVER REJECTED DROP · "+err.message));return;}
   const e=events(),code="JUICE-"+Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x%32]).join("");e.code={code,amount,maxClaims,expiresAt:Date.now()+mins*60000,claims:[],reveal:$("#jj-code-reveal").checked};save(e);history(e,"code",code+" · "+amount+" · "+maxClaims);status("jj-code-result","DROP LIVE · "+code+($("#jj-code-reveal").checked?" · code included in announcement":" · keep this code private; share it with viewers separately"));renderChatEvents();
  };
  $("#jj-rain-launch").onclick=()=>{if(!requireEvents("jj-rain-result"))return;const amount=Number($("#jj-rain-amount").value);if(!Number.isFinite(amount)||amount<=0||amount>1e5)return status("jj-rain-result","Enter a valid amount.");if(window.JJ_API?.configured){window.JJ_API.createRainDrop(amount,60,1000).then(()=>{status("jj-rain-result","SHARED RAIN LIVE · 60-second claim window started.");refreshServerEvents();}).catch(err=>status("jj-rain-result","SERVER REJECTED RAIN · "+err.message));return;}const e=events();e.rain={amount,expiresAt:Date.now()+60000,claims:[]};save(e);history(e,"rain",amount+" credits / 60 seconds");status("jj-rain-result","RAIN LIVE · 60-second claim window started.");renderChatEvents();};
  $("#jj-bounty-post").onclick=()=>{if(!requireEvents("jj-bounty-result"))return;const title=$("#jj-bounty-title").value.trim(),game=$("#jj-bounty-game").value.trim(),mult=Number($("#jj-bounty-mult").value),reward=Number($("#jj-bounty-reward").value);if(!title||!game||mult<1||mult>15000||reward<=0||reward>1e6)return status("jj-bounty-result","Check challenge details.");if(window.JJ_API?.configured){window.JJ_API.createBounty(title,game,mult,reward).then(r=>{const e=events();e.bounty={id:r.id,title,game,multiplier:mult,reward,status:"active",winner:"",server:true};save(e);status("jj-bounty-result","SHARED BOUNTY POSTED · "+title);refreshServerEvents();}).catch(err=>status("jj-bounty-result","SERVER REJECTED BOUNTY · "+err.message));return;}const e=events();e.bounty={title,game,multiplier:mult,reward,status:"active",winner:""};save(e);history(e,"bounty",title);status("jj-bounty-result","BOUNTY POSTED · awaiting a verified winner.");renderChatEvents();};
  $("#jj-bounty-award").onclick=()=>{if(!requireEvents("jj-bounty-result"))return;const e=events(),b=e.bounty,winner=$("#jj-bounty-winner").value.trim();if(!b||b.status!=="active"||!winner)return status("jj-bounty-result","Post an active bounty and enter the winning Gamer Tag.");if(window.JJ_API?.configured){if(!b.server||!b.id)return status("jj-bounty-result","This bounty is not a server event.");window.JJ_API.awardBounty(b.id,winner).then(r=>{b.winner=winner;b.status="claimed";save(e);status("jj-bounty-result","SERVER AWARD PAID · "+r.gamerTag+" · "+money(r.amount));refreshServerEvents();}).catch(err=>status("jj-bounty-result","AWARD FAILED · "+err.message));return;}b.winner=winner;b.status="claimed";b.awardedAt=Date.now();save(e);if(winner.toLowerCase()===identity())window.JJ_WALLET?.demoAdd?.(b.reward);history(e,"bounty-award",winner+" · "+b.reward);status("jj-bounty-result","WINNER RECORDED · "+winner+(winner.toLowerCase()===identity()?" · local demo credits added.":" · cross-player credit requires the shared server wallet."));renderChatEvents();};
  $("#jj-raffle-draw").onclick=()=>{
   if(!requireEvents("jj-raffle-result"))return;
   const prize=Number($("#jj-raffle-prize").value);if(!Number.isFinite(prize)||prize<=0||prize>1e6)return status("jj-raffle-result","Enter a valid prize.");
   if(window.JJ_API?.configured){window.JJ_API.raffles().then(r=>{const active=(r.raffles||[]).find(x=>Number(x.draw_ready)===1);if(!active)throw Error("The server raffle must close before its draw.");const signature=active.id+"|"+Math.round(prize*100);if(!window.__jjPendingRaffleDraw||window.__jjPendingRaffleDraw.signature!==signature){const bytes=new Uint8Array(18);crypto.getRandomValues(bytes);window.__jjPendingRaffleDraw={signature,key:Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("")};}return window.JJ_API.drawRaffle(active.id,prize,window.__jjPendingRaffleDraw.key);}).then(r=>{window.__jjPendingRaffleDraw=null;if($("#jj-raffle-wheel"))$("#jj-raffle-wheel").textContent=r.gamerTag;status("jj-raffle-result","SERVER DRAW · "+r.gamerTag+" wins "+money(r.prize)+" · "+r.tickets+" of "+r.totalTickets+" tickets."+(r.replayed?" · original draw confirmed.":""));announcement("🎟 GOLDEN TICKET WINNER",r.gamerTag+" wins "+money(r.prize)+" virtual credits.","gold");}).catch(err=>status("jj-raffle-result","SERVER DRAW NOT COMPLETED · "+err.message+". Retry to confirm the same draw."));return;}
   const entries=[];const raw=$("#jj-raffle-entries").value.trim();if(raw)raw.split(/\n/).forEach(line=>{const m=line.match(/^\s*([^:]{2,24})\s*:\s*(\d+)\s*$/);if(m&&Number(m[2])>0)entries.push({name:m[1].trim(),tickets:Math.min(100000,Number(m[2]))});});
   const own=Number(localStorage.getItem("jj_raffle_ticket_total")||0);if(!entries.length&&own>0)entries.push({name:user(),tickets:own});
   const total=entries.reduce((n,x)=>n+x.tickets,0);if(!total)return status("jj-raffle-result","No ticket entries are available for this local draw.");
   let pick=Math.floor(Math.random()*total),winner=entries.find(x=>(pick-=x.tickets)<0);$("#jj-raffle-wheel").classList.add("spinning");setTimeout(()=>{$("#jj-raffle-wheel")?.classList.remove("spinning");if($("#jj-raffle-wheel"))$("#jj-raffle-wheel").textContent=winner.name;status("jj-raffle-result","GOLDEN TICKET WINNER · "+winner.name+" · "+winner.tickets+" tickets.");const e=events();e.raffle={winner:winner.name,prize,at:Date.now()};save(e);history(e,"raffle",winner.name+" · "+prize);if(winner.name.toLowerCase()===identity())window.JJ_WALLET?.demoAdd?.(prize);announcement("🎟 GOLDEN TICKET WINNER",winner.name+" wins "+money(prize)+" virtual credits. "+(winner.name.toLowerCase()===identity()?"Local demo credits added.":"Cross-player award awaits connected account settlement."),"gold");},1300);
   };
  $("#jj-mod-pin-save").onclick=()=>{if(window.JJ_API?.configured)return status("jj-mod-pin-status","Rotate Host/Mod access in the server stream_roles table; browser PINs are disabled while connected.");const pin=$("#jj-mod-pin-new").value.trim();if(!/^\d{4,12}$/.test(pin))return status("jj-mod-pin-status","Use 4–12 digits.");try{localStorage.setItem("jj_mod_pin",pin);}catch{return status("jj-mod-pin-status","Could not save PIN in this browser.");}$("#jj-mod-pin-new").value="";status("jj-mod-pin-status","Mod PIN rotated for this browser.");};
  refreshTicketCount();
 }
 function mountChat(){
  const feed=$("#jj-live-chat"),form=$("#jj-chat-compose");if(!feed||!form)return;
  if(!$("#jj-stream-redeem")){const box=document.createElement("div");box.id="jj-stream-redeem";box.className="jj-stream-redeem";box.innerHTML='<label>REDEEM A STREAM CODE<input id="jj-stream-redeem-code" maxlength="32" placeholder="Enter promo code"></label><button type="button" id="jj-stream-redeem-button">REDEEM</button><button type="button" id="jj-stream-rain-claim" hidden>CLAIM RAIN</button><p id="jj-stream-claim-status" role="status"></p>';form.before(box);$("#jj-stream-redeem-button").onclick=()=>claimCode($("#jj-stream-redeem-code").value).then(message=>status("jj-stream-claim-status",message));$("#jj-stream-rain-claim").onclick=claimRain;}
  renderChatEvents();refreshServerEvents();if(!window.__jjServerEventTimer)window.__jjServerEventTimer=window.setInterval(refreshServerEvents,6000);
 }
 document.addEventListener("submit",e=>{
  if(e.target.id!=="jj-chat-compose")return;const input=e.target.querySelector("input"),value=input?.value.trim()||"",m=value.match(/^\/claim\s+([A-Z0-9-]{4,32})$/i);if(!m)return;
  e.preventDefault();e.stopImmediatePropagation();claimCode(m[1]).then(message=>status("jj-stream-claim-status",message));input.value="";
 },true);
 document.addEventListener("jj:chatRendered",renderChatEvents);
 document.addEventListener("jj:walletUpdate",refreshTicketCount);
 document.addEventListener("jj:roleChange",()=>{renderChatEvents();const b=badge(),name=user().toLowerCase();document.querySelectorAll("#jj-live-chat .jj-chat-user").forEach(n=>{n.querySelectorAll(".jj-role-badge").forEach(x=>x.remove());const own=(()=>{const value=String(n.childNodes[0]?.nodeValue||"").trim().toLowerCase();return value===name||value===name+" · local";})();if(b&&own){const tag=document.createElement("span");tag.className="jj-role-badge "+b.cls;tag.textContent="["+b.text+"]";n.appendChild(tag);}});});
 const observer=new MutationObserver(()=>{
  mountDeck();
  // The chat panel is outside #jj-main and is mounted once in start().
  // Do not rebuild chat banners every time the main view changes.
  if($(".jj-vip-rewards-head")&&!$("#jj-vip-rewards-open")){
   const b=document.createElement("button");
   b.type="button";
   b.id="jj-vip-rewards-open";
   b.className="jj-text-action";
   b.textContent="OPEN REWARDS WALLET →";
   $(".jj-vip-rewards-head").append(b);
   b.onclick=openRewardsModal;
  }
}); 
 function openRewardsModal(){
  if($("#jj-vip-rewards-modal"))return;const modal=document.createElement("div");modal.id="jj-vip-rewards-modal";modal.className="jj-vip-modal";modal.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="jj-vip-modal-title"><button type="button" class="jj-vip-modal-close" aria-label="Close">×</button><span>OBSIDIAN REWARDS WALLET</span><h2 id="jj-vip-modal-title">YOUR CLAIMS</h2><div class="jj-vip-modal-row"><b>INSTANT RAKEBACK</b><strong>$0.00</strong><small>3.5% of verified game house edge</small><button disabled>CLAIM RAKEBACK</button></div><div class="jj-vip-modal-row"><b>WEEKLY BOOST</b><strong>NOT YET AVAILABLE</strong><small>Saturday · 12:30 PM UTC</small><button disabled>CLAIM WEEKLY</button></div><div class="jj-vip-modal-row"><b>MONTHLY BONUS</b><strong>NOT YET AVAILABLE</strong><small>Around the 15th</small><button disabled>CLAIM MONTHLY</button></div><p>Claims remain locked until game wagers and settlements are verified by the connected server. No browser-estimated reward balances are displayed.</p></section>';document.body.append(modal);modal.addEventListener("click",e=>{if(e.target===modal||e.target.closest(".jj-vip-modal-close"))modal.remove();});
 }
 window.setInterval(()=>{const r=events().rain,left=r?Math.max(0,Math.ceil((r.expiresAt-Date.now())/1000)):0;const p=$("#jj-rain-countdown");if(p)p.textContent=left+"s remaining";const side=$("#jj-rain-sidebar-timer");if(side){side.hidden=!left;side.textContent=left?"COMMUNITY RAIN · "+left+"s":"";}if(!left&&r&&r.expiresAt<=Date.now()){const e=events();e.rain=null;save(e);renderChatEvents();}},1000);
 function tickRain(){const e=events(),left=e.rain?Math.max(0,Math.ceil((e.rain.expiresAt-Date.now())/1000)):0;const label=left?left+"s":"CLOSED";const cd=$("#jj-rain-countdown");if(cd)cd.textContent=label;const side=$("#jj-rain-sidebar-timer");if(side&&e.rain)side.textContent=left?"COMMUNITY RAIN · "+left+"s":"COMMUNITY RAIN · CLOSED";if(e.rain&&left===0)renderChatEvents();}
 function start(){try{if(!localStorage.getItem("jj_mod_pin"))localStorage.setItem("jj_mod_pin","27420");}catch{}const main=$("#jj-main");if(main){observer.observe(main,{childList:true,subtree:true});mountDeck();}mountChat();tickRain();window.setInterval(tickRain,1000);}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
 window.JJ_CONTROL={getRole:role,getBadge:badge,claimCode};
})();