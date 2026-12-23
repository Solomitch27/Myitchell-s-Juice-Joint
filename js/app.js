/* MYITCHELL'S JUICE JOINT — MIDNIGHT LOUNGE APP SHELL
   Honest modular demo: virtual credits only; online services are not connected.
*/
(() => {
"use strict";
const games=window.JJ_GAMES||[],wallet=window.JJ_WALLET,$=s=>document.querySelector(s);
const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const xpText=n=>Number(n||0).toLocaleString("en-US",{maximumFractionDigits:2})+" XP";
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||"[]");}catch{return[];}};
let current="casino",pendingVaultTransfer=null,featuredMode="house";
function profileData(){try{return JSON.parse(localStorage.getItem("jj_local_profile")||"null");}catch{return null;}}
function profileButton(){const b=$("#jj-profile-button");if(!b)return;const p=profileData();const initial=p&&p.username?p.username.charAt(0).toUpperCase():"S";b.innerHTML='<span class="jj-profile-crest" aria-hidden="true"></span><span class="jj-profile-initial" aria-hidden="true">'+initial+'</span>';b.title=p&&p.username?"Open local profile for "+p.username:"Create your local profile";}
function escapeText(v){return String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function hashLocalPin(pin,salt){const bytes=new TextEncoder().encode(pin),joined=new Uint8Array(salt.length+bytes.length);joined.set(salt);joined.set(bytes,salt.length);const digest=await crypto.subtle.digest('SHA-256',joined);return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');}
function profilePage(){
 const p=profileData();let session=null;try{session=JSON.parse(localStorage.getItem("jj_account_session")||"null");}catch{}
 const active=!!(session?.token&&session?.expiresAt>Date.now());
 page("MY PROFILE","GAMER TAG • SHARED ACCOUNT",'<section class="jj-feature-panel jj-profile-panel"><div class="jj-profile-intro"><span>YOUR LOUNGE ID</span><h2>'+(active?"WELCOME BACK, @"+escapeText(p?.username||"PLAYER"):"CREATE OR SIGN IN")+'</h2><p>Use the same Gamer Tag and four-digit PIN on another device to access this account. Your PIN is verified by the server and is never stored in this page.</p></div><form id="jj-profile-form" autocomplete="off"><label for="jj-profile-username">GAMER TAG</label><input id="jj-profile-username" maxlength="20" minlength="3" pattern="[A-Za-z0-9_]{3,20}" required value="'+escapeText(p?.username||"")+'" placeholder="3–20 letters, numbers or underscores"><label for="jj-profile-pin">4-DIGIT PIN</label><input id="jj-profile-pin" type="password" inputmode="numeric" pattern="[0-9]{4}" minlength="4" maxlength="4" autocomplete="current-password" required placeholder="Your private 4-digit PIN"><div class="jj-profile-actions"><button class="jj-primary-action" id="jj-account-register" type="button">CREATE ACCOUNT</button><button class="jj-primary-action" id="jj-account-login" type="button">SIGN IN</button>'+(active?'<button class="jj-text-action" id="jj-account-logout" type="button">SIGN OUT</button>':"")+'</div><p id="jj-profile-status" class="jj-inline-status" role="status" aria-live="polite">'+(active?"ACCOUNT SESSION ACTIVE ON THIS DEVICE.":"Connect the protected account API to enable cross-device accounts.")+'</p></form>'+(active?'<section class="jj-feature-panel jj-pin-change"><h3>ACCOUNT SECURITY</h3><p>Change your four-digit PIN. Other signed-in devices will be signed out.</p><label for="jj-pin-current">CURRENT PIN</label><input id="jj-pin-current" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="current-password"><label for="jj-pin-new">NEW PIN</label><input id="jj-pin-new" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="new-password"><button class="jj-primary-action" id="jj-account-change-pin" type="button">CHANGE PIN & SIGN OUT OTHER DEVICES</button><p id="jj-pin-change-status" class="jj-inline-status" role="status" aria-live="polite"></p></section>':'')+'<p class="jj-profile-note">Security note: a four-digit PIN has only 10,000 combinations. Server lockouts slow guessing, but do not reuse a banking or email PIN. There is no self-service recovery yet; losing the PIN may mean losing access. Virtual credits only.</p><div id="jj-account-summary" class="jj-account-summary"></div>'+(active?'<section class="jj-feature-panel jj-account-history"><h3>SERVER ACCOUNT ACTIVITY</h3><p>Verified server wallet operations and settled rounds only. Local demo spins are not included.</p><div id="jj-server-history" class="jj-server-history" aria-live="polite">Loading server ledger…</div></section>':'')+'</section>');
 const status=$("#jj-profile-status"),form=$("#jj-profile-form"),tag=$("#jj-profile-username"),pin=$("#jj-profile-pin");

 async function loadServerHistory(){
  const target=$("#jj-server-history");if(!target)return;
  if(!window.JJ_API?.configured){target.textContent="Server history is unavailable until the account API is connected.";return;}
  target.textContent="Loading verified server activity…";
  try{
   const result=await window.JJ_API.walletHistory(),rows=result.transactions||[];
   if(!rows.length){target.textContent="No server wallet operations or settled game rounds have been recorded yet.";return;}
   target.innerHTML='<div class="jj-server-history-list">'+rows.map(t=>{
    const amount=Number(t.amountCents||0)/100,positive=amount>=0,when=new Date(t.createdAt);
    const detail=t.kind==="GAME ROUND"?"Wager "+money(Number(t.wagerCents||0)/100)+" · Payout "+money(Number(t.payoutCents||0)/100)+" · nonce "+t.nonce:String(t.status||"").toUpperCase()+(t.referenceId?" · "+t.referenceId:"");
    return '<article class="jj-server-history-row"><div><strong>'+escapeText(t.kind==="GAME ROUND"?t.type:t.type.replace(/_/g," "))+'</strong><small>'+escapeText(detail)+' · '+(Number.isFinite(when.getTime())?when.toLocaleString():"Date unavailable")+'</small></div><b class="'+(positive?"positive":"negative")+'">'+(positive?"+":"−")+money(Math.abs(amount))+'</b></article>';
   }).join("")+'</div>';
  }catch(err){target.textContent="Server history unavailable: "+(err.message||"connection error");}
 }
 async function connect(mode){
  if(!form.reportValidity())return;
  if(!window.JJ_API?.configured){status.textContent="Account server not configured. Deploy the Worker and set JJ_API_BASE first.";return;}
  const buttons=form.querySelectorAll("button");buttons.forEach(x=>x.disabled=true);status.textContent=mode==="register"?"Creating your shared account…":"Signing in securely…";
  try{
   const result=mode==="register"?await window.JJ_API.accountRegister(tag.value.trim(),pin.value):await window.JJ_API.accountLogin(tag.value.trim(),pin.value);
   localStorage.setItem("jj_account_session",JSON.stringify({token:result.token,expiresAt:result.expiresAt}));
   localStorage.setItem("jj_local_profile",JSON.stringify({username:result.player.gamerTag,accountId:result.player.id,createdAt:new Date().toISOString()}));
   pin.value="";profileButton();status.textContent="SIGNED IN · "+result.player.gamerTag+" · shared account connected.";
   const w=await window.JJ_API.wallet();const summary=$("#jj-account-summary");if(summary)summary.textContent="SHARED SERVER WALLET · "+money(w.credits)+" · VAULT "+money(w.vault)+" · "+String(w.vipTier||"member").toUpperCase()+" VIP. Game spins still use the local demo wallet until verified server settlement is connected.";
   if(!$("#jj-server-history")&&summary){const panel=document.createElement("section");panel.className="jj-feature-panel jj-account-history";panel.innerHTML='<h3>SERVER ACCOUNT ACTIVITY</h3><p>Verified server wallet operations and settled rounds only. Local demo spins are not included.</p><div id="jj-server-history" class="jj-server-history" aria-live="polite">Loading server ledger…</div>';summary.after(panel);}
   await loadServerHistory();if(!$("#jj-account-logout")){const out=document.createElement("button");out.type="button";out.id="jj-account-logout";out.className="jj-text-action";out.textContent="SIGN OUT";form.querySelector(".jj-profile-actions").append(out);out.onclick=logout;}
  }catch(err){status.textContent="Account action failed: "+(err.message||"server unavailable");}
  finally{buttons.forEach(x=>x.disabled=false);}
 }
 async function logout(){try{await window.JJ_API?.accountLogout?.();}catch{}try{localStorage.removeItem("jj_account_session");}catch{}status.textContent="Signed out on this device. Your server account remains saved.";const summary=$("#jj-account-summary");if(summary)summary.textContent="";}
 $("#jj-account-register").onclick=()=>connect("register");$("#jj-account-login").onclick=()=>connect("login");$("#jj-account-logout")?.addEventListener("click",logout);
 const changeButton=$("#jj-account-change-pin");
 if(changeButton)changeButton.onclick=async()=>{
  const current=$("#jj-pin-current").value,newPin=$("#jj-pin-new").value,pinStatus=$("#jj-pin-change-status");
  if(!/^\d{4}$/.test(current)||!/^\d{4}$/.test(newPin)||current===newPin){pinStatus.textContent="Enter your current PIN and a different four-digit PIN.";return;}
  changeButton.disabled=true;pinStatus.textContent="Updating PIN and revoking other device sessions…";
  try{await window.JJ_API.changePin(current,newPin);$("#jj-pin-current").value="";$("#jj-pin-new").value="";pinStatus.textContent="PIN CHANGED · other devices must sign in again. Keep this device signed in."; }
  catch(err){pinStatus.textContent="PIN NOT CHANGED · "+(err.message||"server unavailable");}
  finally{changeButton.disabled=false;}
 };
 if(active&&window.JJ_API?.configured){window.JJ_API.wallet().then(w=>{const summary=$("#jj-account-summary");if(summary)summary.textContent="SHARED SERVER WALLET · "+money(w.credits)+" · VAULT "+money(w.vault)+" · "+String(w.vipTier||"member").toUpperCase()+" VIP. Game spins still use the local demo wallet until verified server settlement is connected.";}).catch(e=>{status.textContent="Account token needs sign-in again: "+e.message;});loadServerHistory();}
}
function updateWallet(){
 if(!wallet)return;
 const b=money(wallet.getBalance()),v=money(wallet.getVault());
 ["#jj-wallet-balance","#jj-compact-wallet-balance","[data-jj-balance]"].forEach(s=>document.querySelectorAll(s).forEach(e=>e.textContent=b));
 ["#jj-vault-balance","[data-jj-vault]","#jj-vault-panel-balance"].forEach(s=>document.querySelectorAll(s).forEach(e=>e.textContent=v));
 const main=$("#jj-vault-total");if(main)main.textContent=v;
}
function card(g,index){
  const fav=read("jj_favorite_games").includes(g.id),queue=read("jj_bonus_hunt").includes(g.id);
  const featured=Number.isInteger(index)&&index<6;
  const artLoading=featured?"eager":"lazy",artPriority=featured&&index<2?"high":"auto";
  return '<article class="jj-game-card" data-game="'+g.id+'" tabindex="0" role="button" aria-label="Launch '+g.name+'" '+(g.status==="live"?'data-launch="'+g.id+'"':'')+'><div class="jj-game-art" data-game-title="'+g.name+'"><img src="'+g.image+'" alt="'+g.name+' artwork" width="720" height="450" loading="'+artLoading+'" fetchpriority="'+artPriority+'" decoding="async" onerror="this.closest(\'.jj-game-art\').classList.add(\'jj-art-missing\')"><span class="jj-game-status">'+(g.status==="live"?"DEMO PLAYABLE":"COMING SOON")+'</span><span class="jj-game-chip" aria-label="'+g.name+' game chip"><img src="'+(g.chip||g.image)+'" alt="'+g.name+' chip" width="200" height="200" loading="eager" fetchpriority="low" decoding="async"></span><span class="jj-art-caption">ORIGINAL GAME ART</span></div><div class="jj-game-info"><h3>'+g.name+'</h3><span class="jj-game-type">'+g.type+'</span><p class="jj-game-description">'+g.description+'</p><div class="jj-card-actions"><button class="jj-game-button" data-launch="'+g.id+'" '+(g.status==="live"?"":"disabled")+'>'+(g.status==="live"?"ENTER GAME":"COMING SOON")+'</button><button class="jj-icon-action" data-favorite="'+g.id+'" aria-label="Toggle favorite" aria-pressed="'+fav+'">'+(fav?"★":"☆")+'</button><button class="jj-icon-action '+(queue?"queued":"")+'" data-queue="'+g.id+'" aria-label="Toggle Bonus Hunt queue" aria-pressed="'+queue+'">✦</button></div></div></article>';
}
function renderCasino(){
 const order=["couch-lock","solos-stash","christmas-heist","bio-hazard-1000","snowball-blitz","midnight-blackjack"];
 const sorted=[...games].sort((a,b)=>{const ai=order.indexOf(a.id),bi=order.indexOf(b.id);return (ai<0?999:ai)-(bi<0?999:bi);});
 const recent=read("jj_recent_games"),featured=$("#jj-featured-games"),lobby=$("#jj-casino-lobby");
 let picks;
 if(featuredMode==="recent"){
  const recentGames=recent.map(id=>sorted.find(g=>g.id===id)).filter(Boolean);
  picks=[...recentGames,...sorted.filter(g=>!recent.includes(g.id)&&g.featured)].slice(0,3);
 }else if(featuredMode==="newest"){
  picks=[...sorted].reverse().slice(0,3);
 }else{
  picks=sorted.filter(g=>g.featured).slice(0,3);
 }
 if(featured)featured.innerHTML=picks.map((g,i)=>card(g,i)).join("");
 if(lobby)lobby.innerHTML=sorted.map((g,i)=>card(g,i+6)).join("");
 document.querySelectorAll("[data-featured-mode]").forEach(b=>{
  const active=b.dataset.featuredMode===featuredMode;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));
 });
}
function renderTopNav(){const nav=$("#jj-top-nav");if(!nav)return;const items=[["casino","⌂","LOBBY"],["casino","♠","CASINO"],["sports","♜","SPORTSBOOK"],["cage","⚄","THE CAGE"],["vip","♛","VIP CLUB"],["lounge","●","CHAT"],["bonus-hunt","✧","PROMOTIONS"]];nav.innerHTML=items.map(([target,mark,label],i)=>`<button type="button" data-section="${target}" class="jj-top-link ${(i===0&&current==="casino")||(i>1&&target===current)?"active":""}" aria-current="${(i===0&&current==="casino")||(i>1&&target===current)?"page":"false"}"><span aria-hidden="true">${mark}</span><small>${label}</small></button>`).join("");}
function renderNav(){
 const nav=$("[data-jj-navigation]");
 if(nav){
  const marks={casino:"⌂",sports:"◎","live-casino":"♦",cage:"T",vault:"V",vip:"♛",lounge:"♧","bonus-hunt":"✦",pitboss:"27"};
  nav.innerHTML=(window.JJ_NAVIGATION||[]).map((x,i)=>'<button class="jj-nav-item '+(x.target===current?"active":"")+'" data-section="'+x.target+'"><span class="jj-nav-mark jj-nav-art nav-art-'+(i+1)+'" aria-hidden="true"></span><span class="jj-nav-label">'+escapeText(x.label)+'</span><i aria-hidden="true"></i></button>').join("");
 }
 renderTopNav();
 renderMobileNav();
}
function renderMobileNav(){
 let bar=$("#jj-mobile-nav");
 if(!bar){bar=document.createElement("nav");bar.id="jj-mobile-nav";bar.setAttribute("aria-label","Main navigation");$("#jj-app")?.appendChild(bar);}
 const items=[["casino","lobby","LOBBY"],["cage","cage","CAGE"],["lounge","lounge","LOUNGE"],["recent-hits","hits","HITS"],["pitboss","activity","ACTIVITY"]];
 bar.innerHTML=items.map(([target,mark,label])=>'<button type="button" '+(target==="lounge"?'data-drawer="chat"':'data-section="'+target+'"')+' class="jj-mobile-tab '+(current===target?"active":"")+'" aria-label="'+(target==="lounge"?"Open lounge chat":label)+'" aria-expanded="'+(target==="lounge"?"false":"")+'" aria-current="'+(current===target?"page":"false")+'"><span class="jj-mobile-emblem emblem-'+mark+'" aria-hidden="true"></span><small>'+label+'</small></button>').join("");
}
function page(title,kicker,body){
 const main=$("#jj-main");if(!main)return;
 const legacyNotice=wallet?.legacyStorageDetected?'<aside class="jj-legacy-storage-notice" role="status"><strong>LEGACY SAVE DETECTED</strong><span>Your existing wallet or Bonus Hunt data is preserved and has not been imported into this local demo. The displayed demo balance is separate; a verified migration is still required.</span></aside>':"";
 main.innerHTML='<div class="jj-page-top"><div><span>'+kicker+'</span><h1>'+title+'</h1></div><button class="jj-back-casino" data-section="casino">← GAMING FLOOR</button></div>'+legacyNotice+body;
}
function vaultPage(){
 const balance=wallet?.getBalance?.()||0,vault=wallet?.getVault?.()||0;
 const history=(wallet?.getTransactions?.()||[]).filter(t=>t.type==="VAULT IN"||t.type==="VAULT OUT").slice(0,8);
 const historyRows=history.length?history.map(t=>'<li><span>'+escapeText(t.note)+' · '+new Date(t.date).toLocaleString()+'</span><strong class="'+(t.type==="VAULT IN"?"positive":"")+'">'+(t.type==="VAULT IN"?"+":"−")+money(t.amount)+'</strong></li>').join(""):'<li class="jj-vault-empty">Your Vault transfer history will appear here.</li>';
 page("HOTBOX VAULT","PRIVATE CREDIT STORAGE",'<section class="jj-feature-panel jj-vault-hero"><span>PROTECTED VIRTUAL CREDITS</span><strong id="jj-vault-total">'+money(vault)+'</strong><p>Move demo credits between your Play Balance and Vault. Your total credits remain the same when you transfer. This is local demo storage, not a bank account.</p><div class="jj-vault-split"><div><small>AVAILABLE TO PLAY</small><strong id="jj-vault-play-total">'+money(balance)+'</strong></div><div><small>STORED IN VAULT</small><strong>'+money(vault)+'</strong></div><div><small>COMBINED CREDITS</small><strong>'+money(balance+vault)+'</strong></div></div></section><div class="jj-two-panels"><section class="jj-feature-panel jj-vault-transfer"><h2>MOVE INTO VAULT</h2><p>Set credits aside from your playable balance.</p><div class="jj-vault-presets"><button type="button" data-vault-preset="in:25">25%</button><button type="button" data-vault-preset="in:50">50%</button><button type="button" data-vault-preset="in:100">MAX</button></div><input id="jj-vault-in" type="number" min="0.01" max="'+balance+'" step="0.01" inputmode="decimal" placeholder="Amount" aria-label="Amount to transfer into Vault"><button class="jj-primary-action" id="jj-vault-deposit">TRANSFER TO VAULT</button><small>Play balance available: '+money(balance)+'</small></section><section class="jj-feature-panel jj-vault-transfer"><h2>RETURN TO PLAY</h2><p>Move stored credits back to your playable balance.</p><div class="jj-vault-presets"><button type="button" data-vault-preset="out:25">25%</button><button type="button" data-vault-preset="out:50">50%</button><button type="button" data-vault-preset="out:100">MAX</button></div><input id="jj-vault-out" type="number" min="0.01" max="'+vault+'" step="0.01" inputmode="decimal" placeholder="Amount" aria-label="Amount to withdraw from Vault"><button class="jj-primary-action" id="jj-vault-withdraw">WITHDRAW TO PLAY</button><small>Vault balance available: '+money(vault)+'</small></section></div><section class="jj-feature-panel jj-vault-history"><div class="jj-section-heading"><div><span>YOUR RECENT MOVEMENTS</span><h2>VAULT ACTIVITY</h2></div></div><ul>'+historyRows+'</ul></section><p class="jj-inline-status" id="jj-vault-status" role="status" aria-live="polite"></p><p class="jj-muted">Each deposit starts a 5-minute Tilt Check lock. Withdrawals require a confirmation after the lock expires. Your local Vault is not encrypted or protected from browser-data clearing, and has no cash value.</p>');
 $("#jj-vault-deposit").onclick=()=>moveVault("in");$("#jj-vault-withdraw").onclick=()=>moveVault("out");
 document.querySelectorAll("[data-vault-preset]").forEach(button=>button.onclick=()=>{const [dir,percent]=button.dataset.vaultPreset.split(":");const available=dir==="in"?wallet.getBalance():wallet.getVault();const input=$(dir==="in"?"#jj-vault-in":"#jj-vault-out");input.value=(available*Number(percent)/100).toFixed(2);});
 if(window.JJ_API?.configured&&(()=>{try{return !!JSON.parse(localStorage.getItem("jj_account_session")||"null")?.token;}catch{return false;}})()){
  window.JJ_API.wallet().then(w=>{wallet.balance=Number(w.credits);wallet.vault=Number(w.vault);wallet.notify();const play=$("#jj-vault-play-total"),stored=$("#jj-vault-total");if(play)play.textContent=money(w.credits);if(stored)stored.textContent=money(w.vault);updateWallet();}).catch(()=>{});
 }
}
async function moveVault(dir){
 const input=$(dir==="in"?"#jj-vault-in":"#jj-vault-out"),amount=Number(input?.value),cents=Math.round(amount*100);
 if(!Number.isFinite(amount)||cents<=0)return;
 if(dir==="in"&&!window.confirm("TILT CHECK: Move "+money(cents/100)+" into the shared Hotbox Vault? These credits will be locked for 5 minutes before they can return to active play."))return;
 if(dir==="out"){
  const unlock=wallet?.getVaultUnlockAt?.()||0;
  if(!window.JJ_API?.configured&&unlock>Date.now()){$("#jj-vault-status").textContent="HOTBOX LOCK ACTIVE · "+Math.ceil((unlock-Date.now())/1000)+" seconds remain.";return;}
  if(!window.confirm("TILT CHECK: Return "+money(cents/100)+" to active play?"))return;
 }
 if(window.JJ_API?.configured){
  const signature=dir+"|"+cents;
  if(!pendingVaultTransfer||pendingVaultTransfer.signature!==signature){
   const bytes=new Uint8Array(18);crypto.getRandomValues(bytes);
   pendingVaultTransfer={signature,key:Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("")};
  }
  const button=$(dir==="in"?"#jj-vault-deposit":"#jj-vault-withdraw");if(button)button.disabled=true;
  try{
   const result=await window.JJ_API.vaultTransfer(dir,cents/100,pendingVaultTransfer.key);
   pendingVaultTransfer=null;wallet.balance=Number(result.credits);wallet.vault=Number(result.vault);wallet.notify();
   vaultPage();$("#jj-vault-status").textContent=dir==="in"?"SHARED VAULT DEPOSIT COMPLETE · 5-minute server lock started.":"SHARED VAULT WITHDRAWAL COMPLETE.";
   updateWallet();return;
  }catch(err){$("#jj-vault-status").textContent="SERVER VAULT TRANSFER FAILED · "+(err.message||"connection error")+". Retry the same amount to safely check its result.";return;}
  finally{if(button)button.disabled=false;}
 }
 const ok=dir==="in"?wallet?.transferToVault(cents/100):wallet?.withdrawFromVault(cents/100);
 if(ok){vaultPage();$("#jj-vault-status").textContent=dir==="in"?"Local Vault locked for 5 minutes.":"Transfer complete.";}
 else{$("#jj-vault-status").textContent="Transfer unavailable. Check the amount and Vault lock timer.";}
 updateWallet();
}
function placeholder(title,kicker,desc,features){
 page(title,kicker,'<section class="jj-feature-panel jj-coming-panel"><div class="jj-coming-mark">✦</div><h2>THE ROOM IS BEING BUILT</h2><p>'+desc+'</p><span class="jj-status-pill">PLATFORM MODULE • NOT CONNECTED YET</span></section><div class="jj-feature-grid">'+features.map(x=>'<article class="jj-feature-panel"><span>'+x[0]+'</span><h3>'+x[1]+'</h3><p>'+x[2]+'</p></article>').join("")+'</div>');
}
function sportsPage(){
 page("SPORTSBOOK","THE SPORTS DESK • LIVE DATA NOT CONNECTED",
 '<section class="jj-destination-hero jj-sports-hero"><div><span class="jj-panel-kicker">THE MIDNIGHT SPORTS DESK</span><h2>EVERY GAME HAS A STORY.</h2><p>A dedicated home for schedules, matchups, scoreboards and market discovery. This preview is deliberately not showing invented odds or live scores.</p><span class="jj-destination-status">DATA PROVIDER NOT CONNECTED</span></div><div class="jj-destination-seal">MJJ<br><b>SPORTS</b><small>VIRTUAL CREDITS</small></div></section>'+
 '<section class="jj-destination-section"><div class="jj-section-heading"><div><span>EXPLORE THE BOARD</span><h2>SPORTS CATEGORIES</h2></div><span class="jj-destination-muted">DISCOVERY ONLY</span></div><div class="jj-sport-category-grid">'+[['🏈','FOOTBALL','Pro & college matchups'],['🏀','BASKETBALL','League schedules & fixtures'],['⚾','BASEBALL','Season fixtures & standings'],['🏒','HOCKEY','League matchups & results'],['⚽','SOCCER','Global competitions'],['🎾','TENNIS','Tours & tournament draws']].map(x=>'<article class="jj-destination-tile"><span>'+x[0]+'</span><div><strong>'+x[1]+'</strong><small>'+x[2]+'</small></div><b>COMING SOON</b></article>').join("")+'</div></section>'+
 '<section class="jj-destination-section jj-sports-board"><div class="jj-section-heading"><div><span>THE MATCH CENTER</span><h2>UPCOMING EVENTS</h2></div><span class="jj-destination-status">AWAITING VERIFIED FEED</span></div><div class="jj-destination-empty"><span>◎</span><strong>YOUR LIVE BOARD WILL APPEAR HERE</strong><p>Connect a licensed sports data source to publish real fixtures, start times, scores and market updates. Until then, no events or prices are fabricated.</p></div></section>'+
 '<section class="jj-destination-section jj-sports-slip"><div><span class="jj-panel-kicker">YOUR BET SLIP</span><h2>BUILD A PICK</h2><p>Selection and settlement controls will be enabled only after the sports feed, virtual-credit ledger and server-side bet settlement are connected.</p></div><div class="jj-sports-slip-state"><strong>NOT ACTIVE</strong><small>NO BETS ACCEPTED</small></div></section>'+
 '<p class="jj-destination-footnote">Preview interface only · No live odds, event data, bet placement or settlement is currently connected · Virtual credits have no cash value.</p>');
}
function liveCasinoPage(){
 const tables=[["♠","LIVE BLACKJACK","Classic dealer-led card tables","TABLE CONCEPT"],["◉","ROULETTE","European wheel & table views","TABLE CONCEPT"],["♦","BACCARAT","Player, banker & tie tables","TABLE CONCEPT"],["✦","GAME SHOWS","Interactive studio-style formats","FUTURE ROOM"]];
 page("LIVE CASINO","THE DEALER FLOOR • PROVIDER NOT CONNECTED",
 '<section class="jj-destination-hero jj-live-hero"><div><span class="jj-panel-kicker">THE DEALER FLOOR</span><h2>COME CLOSER TO THE TABLE.</h2><p>A dedicated live-table destination designed for dealer video, clear table limits, seat availability and a focused game view. No stream or dealer is being simulated here.</p><span class="jj-destination-status">LIVE PROVIDER NOT CONNECTED</span></div><div class="jj-live-emblem"><span>THE</span><strong>DEALER</strong><small>FLOOR</small></div></section>'+
 '<section class="jj-destination-section"><div class="jj-section-heading"><div><span>CHOOSE YOUR ROOM</span><h2>TABLE COLLECTION</h2></div><span class="jj-destination-muted">ROOM PREVIEWS</span></div><div class="jj-live-table-grid">'+tables.map((x,i)=>'<article class="jj-live-table-card"><div class="jj-live-table-art live-art-'+i+'"><span>'+x[0]+'</span><small>'+x[3]+'</small></div><div class="jj-live-table-copy"><h3>'+x[1]+'</h3><p>'+x[2]+'</p><div><span class="jj-destination-status">PROVIDER REQUIRED</span><button type="button" disabled>ROOM OFFLINE</button></div></div></article>').join("")+'</div></section>'+
 '<section class="jj-destination-section jj-live-standards"><div><span class="jj-panel-kicker">WHAT OPENS WHEN CONNECTED</span><h2>A PROPER LIVE TABLE EXPERIENCE</h2><p>Dealer video, table rules, minimum and maximum limits, seat availability, round history and provider-backed game status—all sourced from the live provider rather than house-made placeholders.</p></div><ul><li>Verified provider and table identity</li><li>Clear limits before entering a room</li><li>Real-time stream and table state</li><li>Accessible controls and mobile-first layout</li></ul></section>'+
 '<p class="jj-destination-footnote">Room concepts only · No live dealer stream, provider session or table gameplay is currently connected · Virtual credits only.</p>');
}
function promotionsPage(){
 const ids=read("jj_bonus_hunt"),items=ids.map(id=>games.find(g=>g.id===id)).filter(Boolean),legacyBonuses=wallet?.getLegacyBonusRecords?.()||[];
 const legacyBonusMarkup=legacyBonuses.length?'<section class="jj-feature-panel jj-legacy-bonus-panel"><h2>SAVED BONUS RECORDS</h2><p>Imported from your previous Bonus Hunt save. Original source data remains untouched.</p><div class="jj-hunt-list">'+legacyBonuses.map(b=>'<div><span><strong>'+escapeText(b.gameTitle)+'</strong><small>'+escapeText(b.bonusType)+' · '+Number(b.spinsAwarded||0)+' spins · Bet '+money(b.betSize)+' · Buy '+money(b.buyCost)+' · '+escapeText(b.status)+'</small></span></div>').join('')+'</div></section>':'';

 page("PROMOTIONS","THE MIDNIGHT REWARDS BOARD",
 '<section class="jj-destination-hero jj-promo-hero"><div><span class="jj-panel-kicker">THE JOINT • MEMBER OFFERS</span><h2>GOOD THINGS HAPPEN ON THE FLOOR.</h2><p>A home for published events, community drops, reload information and member campaigns. Offers stay visibly inactive until their rules and delivery are connected.</p><span class="jj-destination-status">PROMOTION ENGINE NOT ACTIVE</span></div><div class="jj-promo-mark">✦<small>THE<br>JOINT</small></div></section>'+
 '<section class="jj-destination-section"><div class="jj-section-heading"><div><span>THE OFFER BOARD</span><h2>MEMBER EXPERIENCES</h2></div></div><div class="jj-promo-grid"><article class="jj-promo-card"><span>01 / COMMUNITY</span><h3>COMMUNITY RAIN</h3><p>Scheduled drops and community participation, published only when server events are enabled.</p><b>NOT SCHEDULED</b></article><article class="jj-promo-card"><span>02 / WEEKLY</span><h3>WEEKLY BOOST</h3><p>Weekly activity rewards require verified wager and settlement records.</p><b>NOT ACTIVE</b></article><article class="jj-promo-card"><span>03 / MONTHLY</span><h3>THE MONTHLY CLUB</h3><p>Member campaigns and tier-based benefits will show their eligibility and terms here.</p><b>NOT ACTIVE</b></article></div></section>'+
 legacyBonusMarkup+
 '<section class="jj-destination-section jj-hunt-summary"><div><span class="jj-panel-kicker">YOUR PERSONAL QUEUE</span><h2>SAVE TO HUNT</h2><p>Keep track of the games you want to return to. Your list is stored on this device.</p></div><div class="jj-hunt-summary-list">'+(items.length?items.map(g=>'<span>'+escapeText(g.name)+'</span>').join(""):'<strong>YOUR HUNT IS EMPTY</strong><small>Save a game from its lobby card to add it here.</small>')+'</div><button class="jj-primary-action" data-section="casino">BROWSE THE CASINO</button></section>'+
 '<p class="jj-destination-footnote">No promotional credit is being issued or accrued on this preview page. Published terms and server-side eligibility will be required before any offer can be claimed.</p>');
}
function bonusPage(){
 const ids=read("jj_bonus_hunt"),items=ids.map(id=>games.find(g=>g.id===id)).filter(Boolean),legacyBonuses=wallet?.getLegacyBonusRecords?.()||[];
 page("BONUS HUNT","YOUR HUNT QUEUE",'<section class="jj-feature-panel"><h2>HUNT LIST</h2><p>Save games to your hunt from the casino lobby. Your queue is stored on this device.</p><div class="jj-hunt-list">'+(items.length?items.map(g=>'<div><strong>'+g.name+'</strong><button data-queue="'+g.id+'">REMOVE</button></div>').join(""):'<p class="jj-empty-state">Your hunt is empty. Add games using the ✦ button on a game card.</p>')+'</div></section>'+(legacyBonuses.length?'<section class="jj-feature-panel jj-legacy-bonus-panel"><h2>SAVED BONUS RECORDS</h2><p>Imported from your previous Bonus Hunt save; source data is preserved.</p><div class="jj-hunt-list">'+legacyBonuses.map(b=>'<div><span><strong>'+escapeText(b.gameTitle)+'</strong><small>'+escapeText(b.bonusType)+' · '+Number(b.spinsAwarded||0)+' spins · Bet '+money(b.betSize)+' · Buy '+money(b.buyCost)+' · '+escapeText(b.status)+'</small></span></div>').join('')+'</div></section>':''));
}
let serverHitsCache=[],serverHitsUpdatedAt=0,serverHitsLoading=false;
function serverHitRow(h){
 const when=new Date(Number(h.created_at)||0),mult=Number(h.multiplier)||0,win=Number(h.win)||0;
 return '<article class="jj-recent-hit-row jj-server-hit"><div><strong>'+escapeText(h.gamer_tag||"LOUNGE PLAYER")+' · '+escapeText(h.game_name||h.game_id||"GAME")+'</strong><small>'+(Number.isFinite(when.getTime())?when.toLocaleString():"Time unavailable")+' · '+(mult>0?mult.toFixed(1)+"×":"WIN")+'</small></div><b>+'+money(win)+'</b></article>';
}
async function refreshServerHits(){
 if(!window.JJ_API?.configured||serverHitsLoading)return;
 serverHitsLoading=true;
 try{
  const result=await window.JJ_API.hits();
  serverHitsCache=Array.isArray(result.hits)?result.hits:[];
  serverHitsUpdatedAt=Date.now();
  const list=$("#jj-server-hit-list"),count=$("#jj-server-hit-count"),state=$("#jj-server-hit-state");
  if(list)list.innerHTML=serverHitsCache.length?serverHitsCache.slice(0,20).map(serverHitRow).join(""):'<p class="jj-empty-state">No server-recorded hits have been published yet.</p>';
  if(count)count.textContent=serverHitsCache.length+" SERVER HITS";
  if(state)state.textContent="SERVER FEED · refreshed "+new Date(serverHitsUpdatedAt).toLocaleTimeString();
  const ticker=$("#jj-live-hit-ticker");
  if(ticker)ticker.innerHTML=serverHitsCache.length?serverHitsCache.slice(0,8).map(h=>'<span><b>'+escapeText(h.gamer_tag||"PLAYER")+'</b> · '+escapeText(h.game_name||h.game_id||"GAME")+' · '+(Number(h.multiplier)||0).toFixed(1)+'× · <strong>+'+money(Number(h.win)||0)+'</strong></span>').join(""):'<span>THE HIT BOARD IS READY · VERIFIED SERVER HIT PUBLISHING IS NOT CONNECTED YET</span>';
 }catch(error){
  const state=$("#jj-server-hit-state");if(state)state.textContent="SERVER FEED UNAVAILABLE · "+(error.message||"connection error");
 }finally{serverHitsLoading=false;}
}
function recentHitsPage(){
 const tx=(wallet?.getTransactions?.()||[]).filter(t=>t.type==="WIN"&&Number(t.amount)>0).slice(0,50);
 const localRows=tx.length?tx.map(t=>'<article class="jj-recent-hit-row"><div><strong>'+escapeText(t.note||"Game win")+'</strong><small>'+new Date(t.date).toLocaleString()+' · THIS DEVICE</small></div><b>+'+money(t.amount)+'</b></article>').join(""):'<p class="jj-empty-state">No local demo wins recorded on this device yet.</p>';
 const serverRows=window.JJ_API?.configured?'<div id="jj-server-hit-list" class="jj-recent-hit-list"><p class="jj-empty-state">Connecting to the server hit feed…</p></div>':'<p class="jj-empty-state">Connect the authenticated lounge backend to view server-recorded hits.</p>';
 const replays=wallet?.getReplays?.()||[];
 page("RECENT HITS","THE MIDNIGHT LOUNGE • HIT BOARD",'<section class="jj-feature-panel jj-recent-hits-page jj-hit-board"><div class="jj-section-heading"><div><span>SHARED LOUNGE FEED</span><h2>THE HIT BOARD</h2></div><div class="jj-hit-board-tools"><strong id="jj-server-hit-count">SERVER FEED</strong><button type="button" class="jj-hit-refresh" data-refresh-hit-feed>↻ REFRESH</button></div></div><p id="jj-server-hit-state" class="jj-hit-feed-state">'+(window.JJ_API?.configured?"Loading server-recorded hits…":"BACKEND NOT CONNECTED")+'</p>'+serverRows+'<p class="jj-muted">Only hits recorded by the server appear in this shared feed. Browser games do not currently publish verified round results, so this feed may be empty until trusted settlement is connected.</p></section><section class="jj-feature-panel jj-recent-hits-page"><div class="jj-section-heading"><div><span>PRIVATE TO THIS DEVICE</span><h2>YOUR LOCAL WINS</h2></div><strong>'+tx.length+' WINS</strong></div><div class="jj-recent-hit-list">'+localRows+'</div><p class="jj-muted">These are local demo wallet wins, not shared player results.</p></section><section class="jj-feature-panel jj-replay-panel"><div class="jj-section-heading"><div><span>50×+ CASCADE SNAPSHOTS</span><h2>BIG WIN REPLAYS</h2></div><strong class="jj-replay-count">'+replays.length+' SAVED</strong></div><div class="jj-replay-list">'+(replays.length?replays.slice(0,12).map(r=>'<article class="jj-replay-row"><div><strong>'+escapeText(r.game||"SLOT GAME")+'</strong><span>'+new Date(r.createdAt).toLocaleString()+' · '+Number(r.rounds||0)+' cascades</span></div><b>'+Number(r.multiplier||0).toFixed(1)+'×</b><strong class="positive">+'+money(r.win)+'</strong><button type="button" data-replay-id="'+escapeText(r.id)+'">REPLAY ↻</button></article>').join(""):'<p class="jj-empty-state">Your 50×+ replay snapshots will be collected here after a qualifying demo win.</p>')+'</div><p class="jj-muted">Replay snapshots are stored on this device and replay the recorded prototype board sequence. They are not server-verified proof of fairness.</p></section>');
 if(window.JJ_API?.configured)refreshServerHits();
}
function activityPage(){
 const stats=wallet?.getSessionStats?.()||{bets:0,wins:0,net:0,count:0,startedAt:new Date().toISOString(),id:"LOCAL"};
 const tx=wallet?.getTransactions?.()||[],replays=wallet?.getReplays?.()||[],started=new Date(stats.startedAt||Date.now()),validStart=Number.isFinite(started.getTime())?started:new Date();
 const returnRatio=stats.bets>0?stats.wins/stats.bets*100:0;
 const rows=tx.slice(0,30).map(t=>'<tr><td>'+new Date(t.date).toLocaleString()+'</td><td>'+escapeText(t.type)+'</td><td>'+escapeText(t.note)+'</td><td class="'+(t.amount>=0?"positive":"negative")+'">'+(t.amount>=0?"+":"−")+money(Math.abs(t.amount))+'</td></tr>').join("");
 const sessionId=escapeText(stats.id||"LOCAL SESSION");
 page("PITBOSS 27","SESSION CONTROL & TRANSPARENCY",'<section class="jj-pitboss-session"><div class="jj-pitboss-heading"><div><span class="jj-panel-kicker">ACTIVE LOCAL DEMO SESSION</span><h2>SESSION CHECK</h2><p>Session '+sessionId+' · Started '+validStart.toLocaleString()+'</p></div><span class="jj-local-badge">LOCAL ONLY</span></div><div class="jj-pitboss-metrics"><div><span>WAGERED</span><strong>'+money(stats.bets)+'</strong></div><div><span>RETURNED</span><strong>'+money(stats.wins)+'</strong></div><div><span>SESSION NET</span><strong class="'+(stats.net>=0?"positive":"negative")+'">'+(stats.net>=0?"+":"−")+money(Math.abs(stats.net))+'</strong></div><div><span>ROUNDS</span><strong>'+stats.count+'</strong></div><div><span>RETURN / WAGER</span><strong>'+returnRatio.toFixed(2)+'%</strong></div></div><div class="jj-pitboss-actions"><p>This is a browser-local session ledger. Return / Wager is a session snapshot, not certified RTP. The separate server seed panel above can verify seed commitments, but demo game outcomes and payouts are not generated or settled by that server proof.</p><button id="jj-reset-session" class="jj-text-action">START NEW SESSION ↻</button><span id="jj-session-status" role="status" aria-live="polite"></span></div></section><section class="jj-feature-panel jj-replay-panel"><div class="jj-section-heading"><div><span>50×+ WIN ARCHIVE</span><h2>BIG WIN REPLAYS</h2></div><strong class="jj-replay-count">'+replays.length+' SAVED</strong></div><div class="jj-replay-list">'+(replays.length?replays.slice(0,12).map(r=>'<article class="jj-replay-row"><div><strong>'+escapeText(r.game)+'</strong><span>'+new Date(r.createdAt).toLocaleString()+' · '+Number(r.rounds||0)+' cascades</span></div><b>'+Number(r.multiplier).toFixed(1)+'×</b><strong class="positive">+'+money(r.win)+'</strong><button type="button" data-replay-id="'+escapeText(r.id)+'">REPLAY ↻</button></article>').join(""):'<p class="jj-empty-state">Wins of 50× or more will be saved here with their board and cascade snapshots.</p>')+'</div><p class="jj-muted">Replay snapshots are stored locally for the illustrated slot prototypes. They show the recorded board sequence; they are not independent proof of game fairness.</p></section><section class="jj-feature-panel jj-activity-panel"><div class="jj-section-heading"><div><span>LOCAL DEMO RECORD</span><h2>RECENT WALLET ACTIVITY</h2></div><button id="jj-clear-history" class="jj-text-action">CLEAR HISTORY</button></div><div class="jj-table-scroll"><table><thead><tr><th>TIME</th><th>TYPE</th><th>DETAIL</th><th>AMOUNT</th></tr></thead><tbody>'+(rows||'<tr><td colspan="4">No activity recorded yet. Play a demo game to begin.</td></tr>')+'</tbody></table></div><p class="jj-muted">History is stored in this browser only. It is not an account ledger and may be cleared with browser data.</p></section>');
 $("#jj-reset-session").onclick=()=>{if(!window.confirm("Start a new local session? Your wallet and lifetime VIP wager total will stay unchanged."))return;wallet.resetSession?.();activityPage();$("#jj-session-status")?.replaceChildren(document.createTextNode("New session started. Wallet and lifetime wager total preserved."));};
 $("#jj-clear-history").onclick=()=>{wallet.transactions=[];try{localStorage.removeItem("jj_demo_transactions");}catch{}navigate("pitboss");};
}
function vipPage(){
 const xp=wallet?.getVipXP?.()??wallet?.getTotalWagered?.()??0,tiers=[{name:"BRONZE",next:5000,rate:"0.25%"},{name:"SILVER",next:15000,rate:"0.50%"},{name:"GOLD",next:30000,rate:"1.00%"},{name:"PLATINUM",next:50000,rate:"2.00%"},{name:"OBSIDIAN",next:Infinity,rate:"3.00%"}];
 let tier=tiers.findIndex(x=>xp<x.next);if(tier<0)tier=tiers.length-1;
 const prior=tier?tiers[tier-1].next:0,goal=tiers[tier].next,progress=Number.isFinite(goal)?Math.max(0,Math.min(100,(xp-prior)/(goal-prior)*100)):100;
 const vipArt={BRONZE:"bronze",SILVER:"silver",GOLD:"gold",PLATINUM:"platinum",OBSIDIAN:"obsidian"};
 const ladder=tiers.map((x,i)=>'<article class="jj-vip-tier '+(i===tier?"current":"")+' has-emblem vip-'+vipArt[x.name]+'"><span class="jj-vip-tier-state">'+(i===tier?"LOCAL DEMO TRACK":i<tier?"LOCAL DEMO MILESTONE":"NEXT DEMO MILESTONE")+'</span><span class="jj-vip-emblem vip-emblem-'+vipArt[x.name]+'" role="img" aria-label="'+x.name+' illustrative VIP emblem"></span><strong>'+x.name+'</strong><small>'+(i===0?"0":xpText(tiers[i-1].next))+' – '+(Number.isFinite(x.next)?xpText(x.next):"TOP TIER")+' · '+x.rate+' RAKEBACK</small></article>').join("");
 page("VIP CLUB","LOYALTY • MEMBERSHIP & REWARDS",
 '<section class="jj-vip-hero"><div class="jj-vip-identity"><span class="jj-vip-emblem jj-vip-hero-emblem vip-emblem-'+vipArt[tiers[tier].name]+'" role="img" aria-label="'+tiers[tier].name+' illustrative demo emblem"></span><div><span class="jj-panel-kicker">LOCAL DEMO PROGRESS · NOT ACCOUNT VIP</span><h2>'+tiers[tier].name+'</h2><p>'+xpText(xp)+' saved on this browser. This progress is not a verified server membership rank.</p></div></div><div class="jj-vip-progress"><div><span>LOCAL PROGRESS TO '+(Number.isFinite(goal)?tiers[tier+1]?.name||"NEXT TIER":"TOP TIER")+'</span><strong>'+progress.toFixed(1)+'%</strong></div><div class="jj-vip-track"><span style="width:'+progress.toFixed(1)+'%"></span></div><small>'+(Number.isFinite(goal)?xpText(Math.max(0,goal-xp))+' MORE TO NEXT TIER':"TOP DEMO MILESTONE REACHED")+'</small></div></section>'+
 '<section class="jj-vip-server-panel jj-vip-legacy-panel"><div><span class="jj-panel-kicker">PRESERVED LEGACY RECORD</span><h2>YOUR SAVED REWARDS</h2><p>Saved rakeback: '+money(Number(wallet?.getLegacyWalletSnapshot?.()?.rakebackAvailable)||0)+' · Weekly claim timestamp: '+String(Number(wallet?.getLegacyWalletSnapshot?.()?.weeklyBoostLastClaim)||0)+' · Monthly claim timestamp: '+String(Number(wallet?.getLegacyWalletSnapshot?.()?.monthlyBonusLastClaim)||0)+' · Saved raffle tickets: '+String(Number(wallet?.getLegacyWalletSnapshot?.()?.raffleTickets)||0)+' · Daily reloads remaining: '+String(Number(wallet?.getLegacyWalletSnapshot?.()?.dailyReloadsRemaining)||0)+' · Legacy Tab active: '+(wallet?.getLegacyWalletSnapshot?.()?.tabLoanActive?'YES':'NO')+' · Legacy spins: '+String(Number(wallet?.getLegacyWalletSnapshot?.()?.stats?.spinsPlayed)||0)+' · Lifetime won: '+money(Number(wallet?.getLegacyWalletSnapshot?.()?.stats?.totalWon)||0)+' · Biggest multiplier: '+String(Number(wallet?.getLegacyWalletSnapshot?.()?.stats?.biggestMultiplier)||0)+'×. These browser records are preserved for review and are not server-verified or claimable.</p></div></section>'+'<section class="jj-vip-server-panel"><div><span class="jj-panel-kicker">ACCOUNT-LEVEL REWARD RECORD</span><h2>VERIFIED REWARDS</h2><p id="jj-vip-server-state">Sign in and connect the account service to check your server reward record.</p></div><div class="jj-vip-server-metrics"><div><small>VERIFIED WAGERS</small><strong id="jj-vip-verified-bets">—</strong></div><div><small>REWARDS CLAIMED</small><strong id="jj-vip-claimed">—</strong></div><div><small>CLAIMABLE NOW</small><strong id="jj-vip-claimable">—</strong></div></div></section>'+
 '<section class="jj-vip-rewards-head"><div><span class="jj-panel-kicker">THE MIDNIGHT REWARDS PROGRAM</span><h2>THREE WAYS TO EARN</h2><p>Reward rules are displayed for transparency. Nothing is accrued or paid until verified game settlement and the reward policy are active.</p></div><span class="jj-vip-live-state" id="jj-vip-live-state">REWARD ENGINE NOT ACTIVE</span></section>'+
 '<section class="jj-vip-reward-grid"><article class="jj-vip-reward-card rakeback"><span class="jj-vip-reward-icon">↩</span><small>INACTIVE · SERVER SETTLEMENT REQUIRED</small><h3>RAKEBACK</h3><strong>0.25–3.00% <em>tier-based rakeback</em></strong><p>Proposed calculation for eligible, server-verified wagers:</p><div class="jj-vip-formula">Verified wager × game house-edge rate × active tier rate</div><button type="button" disabled>CLAIM RAKEBACK · INACTIVE</button><small class="jj-vip-card-note">No rakeback is currently accruing. Claims remain disabled.</small></article>'+
 '<article class="jj-vip-reward-card weekly"><span class="jj-vip-reward-icon">✦</span><small>WEEKLY · POLICY NOT ACTIVE</small><h3>WEEKLY BOOST</h3><strong>12:30 PM <em>UTC · proposed</em></strong><p>Planned calculation from VIP status, eligible weekly wagers, game edge and settled net results.</p><div class="jj-vip-formula">Tier base + wager/edge reward + loss boost</div><small class="jj-vip-card-note">Timing and tier rates must be published in an active server policy.</small></article>'+
 '<article class="jj-vip-reward-card monthly"><span class="jj-vip-reward-icon">♛</span><small>MONTHLY · POLICY NOT ACTIVE</small><h3>MONTHLY BONUS</h3><strong>VIP STATUS <em>+ activity</em></strong><p>Planned member campaign based on verified rank, 30-day volume, game edge and settled profit or loss.</p><div class="jj-vip-formula">Tier + 30-day volume + edge + P/L</div><small class="jj-vip-card-note">No coupon, reload or bonus is currently issued.</small></article></section>'+
 '<section class="jj-vip-reward-details"><div><span class="jj-panel-kicker">HOW REWARDS SHOULD BE MEASURED</span><h3>FAIR, GAME-AWARE REWARD CALCULATIONS</h3><p>Eligible wager events must come from trusted server settlement. Different game edges can contribute differently; weekly and monthly loss boosts must use settled net results, not browser estimates or wager volume alone.</p></div><div class="jj-vip-schedule"><div><span>EVERY ELIGIBLE BET</span><strong>Rakeback accrual</strong></div><div><span>WEEKLY POLICY WINDOW</span><strong>Weekly Boost</strong></div><div><span>MONTHLY POLICY WINDOW</span><strong>Monthly Bonus</strong></div></div></section>'+
 '<section class="jj-vip-tier-section"><span class="jj-panel-kicker">ILLUSTRATIVE LOCAL MILESTONES</span><h3>DEMO PROGRESSION LADDER</h3><div class="jj-vip-ladder">'+ladder+'</div><p class="jj-vip-integrity-note">These four milestones are a local interface preview only. They do not update the server account’s VIP tier or unlock benefits.</p></section>'+
 '<p class="jj-vip-integrity-note" role="status">REWARD ENGINE NOT ACTIVE. The current slot demos report wagers from the browser and do not send independently verified bet, payout, game-edge and net-result records to the server. No rewards are being accrued or paid. Virtual credits only.</p>');
 if(window.JJ_API?.configured){
  const signedIn=(()=>{try{return !!JSON.parse(localStorage.getItem("jj_account_session")||"null")?.token;}catch{return false;}})();
  if(signedIn){
   window.JJ_API.rewards().then(data=>{
    const state=$("#jj-vip-server-state"),active=$("#jj-vip-live-state");
    if(state)state.textContent=data.active?"Server reward engine reports active.":"Server account checked · verified settlement feed is not connected; no rewards are claimable.";
    if(active)active.textContent=data.active?"SERVER REWARD ENGINE ACTIVE":"SETTLEMENT NOT CONNECTED";
    const bets=$("#jj-vip-verified-bets"),claimed=$("#jj-vip-claimed"),claimable=$("#jj-vip-claimable");
    if(bets)bets.textContent=Number(data.verifiedBets||0).toLocaleString("en-US");
    if(claimed)claimed.textContent=money(Number(data.claimed||0));
    if(claimable)claimable.textContent=money(Number(data.claimable||0));
   }).catch(error=>{const state=$("#jj-vip-server-state");if(state)state.textContent="Server reward record unavailable · "+(error.message||"connection error");});
  }else{const state=$("#jj-vip-server-state");if(state)state.textContent="Account service is configured, but you are not signed in. Sign in from Your Profile to view verified reward records.";}
 }else{const state=$("#jj-vip-server-state");if(state)state.textContent="ACCOUNT API NOT CONFIGURED · This panel is a preview; no account reward data is available.";}
}

function cagePage(){
 const balance=wallet?.getBalance?.()||0,vault=wallet?.getVault?.()||0;
 const reload=wallet?.getDailyReloadStatus?.()||{claims:0,remaining:1,amount:4000,available:balance===0,totalClaims:0,progress:0};
 const activity=(wallet?.getTransactions?.()||[]).filter(t=>["VAULT IN","VAULT OUT","PROMO"].includes(t.type)).slice(0,8);
 const tab=wallet?.getTabStatus?.()||{debt:0,limit:2500,available:false,garnishRate:.30},unlock=wallet?.getVaultUnlockAt?.()||0;
 const rows=activity.length?activity.map(t=>'<li><span><b>'+escapeText(t.type==="VAULT OUT"?"CHIPS ISSUED":t.type==="VAULT IN"?"CHIPS RETURNED":"DAILY RELOAD")+'</b><small>'+escapeText(t.note||"Cashier transaction")+' · '+new Date(t.date).toLocaleString()+'</small></span><strong class="'+(t.type==="VAULT OUT"?"is-in":"")+'">'+(t.type==="VAULT IN"?"−":"+")+money(t.amount)+'</strong></li>').join(""):'<li class="jj-cage-empty">Your cashier transactions will show here.</li>';
 page("THE CAGE","THE CASHIER • CHIP EXCHANGE & PLAYER SERVICES",'<section class="jj-cage-counter"><div class="jj-cage-counter-copy"><span class="jj-panel-kicker">WELCOME TO THE CAGE</span><h2>THE CASHIER WINDOW</h2><p>Exchange your stored virtual credits for playable chips, return chips to storage, and collect your daily player reload.</p></div><div class="jj-cage-balances"><div><small>PLAY CHIPS AVAILABLE</small><strong id="jj-cage-play-balance">'+money(balance)+'</strong></div><div><small>HELD IN THE VAULT</small><strong id="jj-cage-vault-balance">'+money(vault)+'</strong></div><div><small>TOTAL VIRTUAL CREDITS</small><strong>'+money(balance+vault)+'</strong></div></div></section><section class="jj-cage-window-grid"><article class="jj-cage-window"><span class="jj-cage-window-number">WINDOW 01</span><h3>GET PLAYING CHIPS</h3><p>Move credits from your Vault into your available Play Balance.</p><div class="jj-cage-presets"><button type="button" data-cage-preset="buy:25">25%</button><button type="button" data-cage-preset="buy:50">50%</button><button type="button" data-cage-preset="buy:100">MAX</button></div><label for="jj-cage-buy-amount">AMOUNT TO EXCHANGE</label><input id="jj-cage-buy-amount" type="number" min="0.01" max="'+vault+'" step="0.01" inputmode="decimal" placeholder="Enter amount"><button class="jj-cage-action" type="button" data-cage-transfer="buy">EXCHANGE FOR PLAY CHIPS</button><small>Vault available: '+money(vault)+'</small></article><article class="jj-cage-window"><span class="jj-cage-window-number">WINDOW 02</span><h3>RETURN UNUSED PLAY CHIPS</h3><p>Move unused Play Balance back into your Vault for storage.</p><div class="jj-cage-presets"><button type="button" data-cage-preset="cashout:25">25%</button><button type="button" data-cage-preset="cashout:50">50%</button><button type="button" data-cage-preset="cashout:100">MAX</button></div><label for="jj-cage-cashout-amount">AMOUNT TO RETURN</label><input id="jj-cage-cashout-amount" type="number" min="0.01" max="'+balance+'" step="0.01" inputmode="decimal" placeholder="Enter amount"><button class="jj-cage-action secondary" type="button" data-cage-transfer="cashout">RETURN CHIPS TO VAULT</button><small>Play chips available: '+money(balance)+'</small></article></section><section class="jj-cage-reload"><div><span class="jj-panel-kicker">PLAYER SERVICES • DAILY ALLOWANCE</span><h2>DAILY CHIP RELOAD</h2><p>Only available when your Play Balance is exactly <strong>$0.00</strong>. Claim one $4,000 emergency reload, then wait 24 hours.</p><div class="jj-cage-reload-count"><strong>'+reload.progress+'/5</strong><span>FIVE-CLAIM PROGRESS · ONE CLAIM EVERY 24 HOURS</span></div></div><button class="jj-cage-reload-button" data-daily-reload '+(reload.available?"":"disabled")+'>'+(reload.available?"CLAIM +$4,000":(balance>0?"AVAILABLE AT $0 BALANCE":"DAILY RELOADS USED"))+'</button><small class="jj-cage-reload-note">Available again 24 hours after your last claim · Only claimable at $0.00 Play Balance · Virtual credits only</small></section><section class="jj-cage-activity"><div class="jj-section-heading"><div><span>CASHIER RECORD</span><h2>RECENT TRANSACTIONS</h2></div></div><ul>'+rows+'</ul></section><section class="jj-hotbox-panel"><div><span class="jj-panel-kicker">HOTBOX VAULT • TILT CHECK</span><h2>LOCK IT. LET THE MOMENT PASS.</h2><p>'+(unlock>Date.now()?"VAULT LOCK ACTIVE · "+Math.ceil((unlock-Date.now())/60000)+" MINUTE(S) REMAINING":"No active cooldown. Deposits lock for five minutes.")+'</p></div><strong>'+money(vault)+'</strong><small>Protected virtual credits · five-minute cooldown after each deposit</small></section><section class="jj-tab-panel"><div><span class="jj-panel-kicker">EMERGENCY PLAY-CREDIT LINE</span><h2>ZERO-BALANCE TAB</h2><p>Only unlocks when both Play Balance and Vault are exactly $0.00. Future wins automatically send 30% toward the outstanding Tab until it is repaid.</p><strong>'+money(tab.debt)+' <small>OUTSTANDING</small></strong><button type="button" class="jj-cage-action" data-claim-tab '+(tab.available?"":"disabled")+'>'+(tab.available?"OPEN $2,500 TAB":tab.debt>0?"TAB ACTIVE · 30% WIN GARNISH":"AVAILABLE ONLY AT $0.00 PLAY + VAULT")+'</button><small>Virtual credits only · $2,500 local demo limit · no cash value</small></div></section><p class="jj-cage-disclaimer">The Cage exchanges virtual demo credits only. No deposits, withdrawals, prizes, or cash redemption are available. Balances and transaction history are stored locally in this browser.</p><button type="button" class="jj-cage-action secondary jj-cage-open-vault" data-section="vault">OPEN THE VAULT · VIEW STORED CREDITS</button><p id="jj-cage-status" class="jj-inline-status" role="status" aria-live="polite"></p>');
}
function dashboardPanels(){
 const tx=wallet?.getTransactions?.()||[],stats=wallet?.getSessionStats?.()||{bets:0,wins:0,net:0,count:0};
 const hunt=read("jj_bonus_hunt"),xp=wallet?.getVipXP?.()??wallet?.getTotalWagered?.()??0;
 const tiers=[{name:"BRONZE",next:5000,rate:"0.25%"},{name:"SILVER",next:15000,rate:"0.50%"},{name:"GOLD",next:30000,rate:"1.00%"},{name:"PLATINUM",next:50000,rate:"2.00%"},{name:"OBSIDIAN",next:Infinity,rate:"3.00%"}];
 let tier=tiers.findIndex(t=>xp<t.next);if(tier<0)tier=tiers.length-1;
 const prior=tier?tiers[tier-1].next:0,goal=tiers[tier].next,progress=Number.isFinite(goal)?Math.max(0,Math.min(100,(xp-prior)/(goal-prior)*100)):100;
 const hits=tx.filter(t=>t.type==="WIN"&&Number(t.amount)>0).slice(0,3);
 const hitRows=hits.length?hits.map(t=>'<li><span>'+escapeText(t.note||"Game win")+'</span><strong>+'+money(t.amount)+'</strong></li>').join(""):'<li class="jj-empty-hit">Your recent wins will appear here after a game round.</li>';
 return '<section id="jj-bottom-panels" aria-label="Lounge dashboard"><article class="jj-panel jj-panel-vip"><div class="jj-panel-kicker">LOCAL DEMO PROGRESS · NOT ACCOUNT VIP</div><h2>VIP CLUB</h2><strong class="jj-panel-metric">'+tiers[tier].name+'</strong><p>'+xpText(xp)+' saved local VIP XP</p><div class="jj-vip-track"><span style="width:'+progress.toFixed(1)+'%"></span></div><small class="jj-panel-foot">'+(Number.isFinite(goal)?xpText(Math.max(0,goal-xp))+' TO NEXT TIER':"TOP TIER REACHED")+'</small><button class="jj-text-action" data-section="vip">VIEW VIP STATUS →</button></article><article class="jj-panel jj-panel-cage"><div class="jj-panel-kicker">CASHIER WINDOW • OPEN</div><h2>THE CAGE</h2><strong class="jj-panel-metric">CHIP EXCHANGE</strong><p>Collect reloads, exchange stored credits for play chips, and review cashier activity.</p><button class="jj-text-action" data-section="cage">VISIT THE CASHIER →</button></article><article class="jj-panel jj-panel-hits" role="button" tabindex="0" data-section="recent-hits"><div class="jj-panel-kicker">LOCAL DEMO WINS · TAP TO OPEN</div><h2>RECENT HITS</h2><div class="jj-live-hit-ticker" id="jj-live-hit-ticker"><span>LOADING SERVER HIT BOARD…</span></div><ul class="jj-hit-list">'+hitRows+'</ul><div class="jj-panel-foot">'+stats.count+' LOCAL ROUNDS · '+(stats.net>=0?"+":"−")+money(Math.abs(stats.net))+' SESSION NET</div><button class="jj-text-action" data-section="recent-hits">OPEN HIT BOARD & REPLAYS →</button></article><article class="jj-panel jj-panel-lounge"><div class="jj-panel-kicker">THE SOCIAL FLOOR</div><h2>THE LOUNGE</h2><strong class="jj-panel-metric">PULL UP A SEAT</strong><p>Chat, player tips and community drops activate after the protected server connection is provisioned.</p><button class="jj-text-action" data-section="lounge">ENTER THE LOUNGE →</button></article></section>';
}
function refreshDashboardPanels(){const panel=$("#jj-bottom-panels");if(!panel)return;const wrap=document.createElement("div");wrap.innerHTML=dashboardPanels();panel.replaceWith(wrap.firstElementChild);}
function compactHomeFeatures(){
 const xp=wallet?.getVipXP?.()??wallet?.getTotalWagered?.()??0,tiers=[{name:"BRONZE",next:5000,rate:"0.25%"},{name:"SILVER",next:15000,rate:"0.50%"},{name:"GOLD",next:30000,rate:"1.00%"},{name:"PLATINUM",next:50000,rate:"2.00%"},{name:"OBSIDIAN",next:Infinity,rate:"3.00%"}];
 let tier=tiers.findIndex(x=>xp<x.next);if(tier<0)tier=tiers.length-1;
 const prior=tier?tiers[tier-1].next:0,goal=tiers[tier].next,progress=Number.isFinite(goal)?Math.max(0,Math.min(100,(xp-prior)/(goal-prior)*100)):100;
 return '<section class="jj-compact-feature-row" aria-label="Lounge shortcuts"><article class="jj-compact-feature jj-compact-wallet"><span>LOCAL DEMO WALLET</span><strong id="jj-compact-wallet-balance">'+money(wallet?.getBalance?.()||0)+'</strong><div><button type="button" data-section="cage">DEPOSIT / CAGE</button><button type="button" data-section="vault">VAULT</button><button type="button" data-section="pitboss">HISTORY</button></div></article><article class="jj-compact-feature"><span>VIP CLUB · LOCAL DEMO '+tiers[tier].name+'</span><strong>'+xpText(xp)+' XP</strong><div class="jj-compact-progress"><i style="width:'+progress.toFixed(1)+'%"></i></div><button type="button" data-section="vip">VIEW VIP →</button></article><article class="jj-compact-feature"><span>SPORTSBOOK</span><strong>THE SPORTS DESK</strong><p>Sportsbook preview · virtual credits only.</p><button type="button" data-section="sports">BET NOW →</button></article></section>';
}
function setDrawer(name,open){
 const mobile=window.matchMedia("(max-width:900px)").matches;
 const el=$(name==="sidebar"?"#jj-sidebar":"#jj-chat-panel"),button=$('[data-drawer="'+name+'"]');
 if(!el)return;
 if(open){const other=$(name==="sidebar"?"#jj-chat-panel":"#jj-sidebar");other?.classList.remove("jj-drawer-open");other?.setAttribute("aria-hidden",String(mobile));if(other)other.inert=mobile;}
 el.classList.toggle("jj-drawer-open",open);el.setAttribute("aria-hidden",String(mobile&&!open));el.inert=mobile&&!open;if(button)button.setAttribute("aria-expanded",String(open));
 let backdrop=$("#jj-drawer-backdrop");
 if(!backdrop){backdrop=document.createElement("button");backdrop.type="button";backdrop.id="jj-drawer-backdrop";backdrop.setAttribute("aria-label","Close navigation panel");backdrop.hidden=true;backdrop.addEventListener("click",()=>{setDrawer("sidebar",false);setDrawer("chat",false);});document.body.appendChild(backdrop);}
 const anyOpen=mobile&&!!document.querySelector("#jj-sidebar.jj-drawer-open,#jj-chat-panel.jj-drawer-open");backdrop.hidden=!anyOpen;
}
function navigate(target){
 setDrawer("sidebar",false);setDrawer("chat",false);
 current=target;renderNav();
 if(target==="casino"){
  const main=$("#jj-main");main.innerHTML='<section id="jj-lounge-banner" aria-label="Welcome to the Midnight Lounge"><div class="jj-hero-copy"><span class="jj-hero-eyebrow">✦ MYITCHELL’S JUICE JOINT PRESENTS</span><h1>WELCOME TO THE <em>MIDNIGHT LOUNGE</em></h1><p>Your seat is waiting. Find your favorite games, settle in, and enjoy the floor.</p><div class="jj-hero-actions"><a class="jj-hero-cta" href="#jj-featured-games">EXPLORE THE FLOOR <b>→</b></a><button type="button" class="jj-hero-secondary" data-section="cage">VISIT THE CAGE</button></div></div><div class="jj-hero-stamp"><span>THE</span><strong>JOINT</strong><small>EST. 2026 · VIRTUAL CREDITS</small></div></section><section class="jj-lobby-tools" aria-label="Browse casino games"><div class="jj-lobby-search"><span>⌕</span><input id="jj-game-search" type="search" placeholder="Find a game on the floor..." aria-label="Find a game"></div><div class="jj-category-tabs"><button type="button" data-filter="All" class="active">ALL GAMES</button><button type="button" data-filter="Slots">SLOTS</button><button type="button" data-filter="Table Games">TABLE GAMES</button><button type="button" data-filter="Favorites">FAVORITES</button><button type="button" data-filter="Recently Played">RECENT</button></div></section><section class="jj-content-section jj-featured-floor"><div class="jj-floor-heading"><div><span>THREE SPOTS · ROTATING FLOOR PICKS</span><h1>FEATURED ON THE FLOOR</h1></div><button type="button" class="jj-view-all" data-view-all>SHOW ALL <b>→</b></button></div><div class="jj-featured-modes" role="group" aria-label="Featured game selection"><button type="button" data-featured-mode="house" class="active" aria-pressed="true">HOUSE PICKS</button><button type="button" data-featured-mode="recent" aria-pressed="false">RECENTLY PLAYED</button><button type="button" data-featured-mode="newest" aria-pressed="false">NEWEST</button></div><div id="jj-featured-games" class="jj-featured-grid"></div></section><section class="jj-content-section jj-full-floor"><div class="jj-floor-heading"><div><span>THE COMPLETE COLLECTION</span><h2>EXPLORE THE CASINO</h2></div><span class="jj-floor-count">'+games.length+' GAMES</span></div><div id="jj-casino-lobby" class="jj-game-grid" aria-live="polite"></div></section>'+compactHomeFeatures()+'<section class="jj-lounge-signoff"><span>✦ THE MIDNIGHT LOUNGE</span><strong>GOOD TIMES. GREAT GAMES. YOUR JOINT.</strong><p>Virtual credits only · No cash value</p></section>';
  renderCasino();applyFilters();
 }else if(target==="vault")vaultPage();
 else if(target==="bonus-hunt")promotionsPage();
 else if(target==="recent-hits")recentHitsPage();
 else if(target==="live-casino")liveCasinoPage();
 else if(target==="sports")sportsPage();
 else if(target==="cage")cagePage();
 else if(target==="vip")vipPage();
 else if(target==="lounge"){if(window.JJ_COMMUNITY?.render)window.JJ_COMMUNITY.render();else placeholder("THE LOUNGE","SOCIAL FLOOR","Community tools are loading.",[]);}
 else if(target==="pitboss")activityPage();
 else if(target==="profile")profilePage();
}
function bind(){
 document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){setDrawer("sidebar",false);setDrawer("chat",false);return;}
  if((e.key==="Enter"||e.key===" ")&&e.target.matches(".jj-game-card[role='button'][data-launch]")){
   e.preventDefault();const id=e.target.dataset.launch;
   if(e.target.querySelector(".jj-game-button:disabled"))return;
   store("jj_recent_games",[id,...read("jj_recent_games").filter(x=>x!==id)].slice(0,10));
   document.dispatchEvent(new CustomEvent("jj:launchGame",{detail:{gameId:id}}));
  }
 });
 document.addEventListener("click",e=>{
  const nav=e.target.closest("[data-section]");if(nav){e.preventDefault();navigate(nav.dataset.section);return;}
  const fav=e.target.closest("[data-favorite]");if(fav){const a=read("jj_favorite_games"),id=fav.dataset.favorite;store("jj_favorite_games",a.includes(id)?a.filter(x=>x!==id):[...a,id]);navigate(current);return;}
  const q=e.target.closest("[data-queue]");if(q){const a=read("jj_bonus_hunt"),id=q.dataset.queue,next=a.includes(id)?a.filter(x=>x!==id):[...a,id];store("jj_bonus_hunt",next);document.dispatchEvent(new CustomEvent("jj:bonusHuntUpdate",{detail:{gameId:id,queued:next.includes(id)}}));return;}
  const hitRefresh=e.target.closest("[data-refresh-hit-feed]");if(hitRefresh){if(!window.JJ_API?.configured){const state=$("#jj-server-hit-state");if(state)state.textContent="SERVER FEED NOT CONNECTED";return;}hitRefresh.disabled=true;hitRefresh.textContent="REFRESHING…";refreshServerHits().finally(()=>{hitRefresh.disabled=false;hitRefresh.textContent="↻ REFRESH";});return;}
  const replayButton=e.target.closest("[data-replay-id]");if(replayButton){if(!window.JJ_MULTI_DEMOS?.replay?.(replayButton.dataset.replayId))$("#jj-session-status")?.replaceChildren(document.createTextNode("That replay is unavailable or a game is already active."));return;}
  const filter=e.target.closest("[data-filter]");if(filter){document.querySelectorAll("[data-filter]").forEach(b=>b.classList.toggle("active",b===filter));applyFilters();return;}
  const cageTransfer=e.target.closest("[data-cage-transfer]");
  if(cageTransfer){
   const mode=cageTransfer.dataset.cageTransfer,input=$(mode==="buy"?"#jj-cage-buy-amount":"#jj-cage-cashout-amount"),amount=Number(input?.value);
   if(mode==="buy"){
    const unlock=wallet?.getVaultUnlockAt?.()||0;if(unlock>Date.now()){const status=$("#jj-cage-status");if(status)status.textContent="HOTBOX TILT CHECK LOCK · "+Math.ceil((unlock-Date.now())/1000)+" seconds remain.";return;}
    if(!window.confirm("TILT CHECK: Return "+money(amount)+" from the Vault to active play?"))return;
   }else if(!window.confirm("TILT CHECK: Lock "+money(amount)+" in the Hotbox Vault for five minutes?"))return;
   const ok=mode==="buy"?wallet?.withdrawFromVault?.(amount):wallet?.transferToVault?.(amount);
   if(!ok){const status=$("#jj-cage-status");if(status)status.textContent="Transfer unavailable. Check the amount and Vault cooldown.";return;}
   cagePage();const status=$("#jj-cage-status");if(status)status.textContent=mode==="buy"?"Vault credits returned to play.":"Credits locked in Hotbox Vault for five minutes.";return;
  }
  const cagePreset=e.target.closest("[data-cage-preset]");
  if(cagePreset){const [mode,percent]=cagePreset.dataset.cagePreset.split(":");const available=mode==="buy"?wallet.getVault():wallet.getBalance();const input=$(mode==="buy"?"#jj-cage-buy-amount":"#jj-cage-cashout-amount");if(input)input.value=(available*Number(percent)/100).toFixed(2);return;}
  const tabClaim=e.target.closest("[data-claim-tab]");if(tabClaim&&!tabClaim.disabled){const result=wallet?.claimTab?.();if(result){cagePage();}else{const status=$("#jj-cage-status");if(status)status.textContent="The Tab only opens at a $0.00 balance and cannot be reopened while a balance is outstanding.";}return;}
  const reload=e.target.closest("[data-daily-reload]");if(reload&&!reload.disabled){const result=wallet?.claimDailyReload?.();if(result){cagePage();}else{const status=$("#jj-cage-status");if(status)status.textContent="Reloads are only claimable at a $0.00 Play Balance, up to four times per day."; }return;}
  const featuredTab=e.target.closest("[data-featured-mode]");if(featuredTab){featuredMode=featuredTab.dataset.featuredMode;renderCasino();applyFilters();return;}   const launch=e.target.closest("[data-launch]");if(launch&&!launch.disabled){const id=launch.dataset.launch;store("jj_recent_games",[id,...read("jj_recent_games").filter(x=>x!==id)].slice(0,10));document.dispatchEvent(new CustomEvent("jj:launchGame",{detail:{gameId:id}}));}
 });
 document.addEventListener("input",e=>{if(e.target.id==="jj-game-search"||e.target.id==="jj-global-search")applyFilters();});
 document.addEventListener("submit",async e=>{if(e.target.id!=="jj-chat-compose")return;e.preventDefault();const input=e.target.querySelector("textarea, input"),feed=$("#jj-live-chat"),value=input?.value.trim();if(!value||!feed)return;if(!window.JJ_API?.configured){const item=document.createElement("p"),badge=document.createElement("b");badge.className="jj-chat-user";const name=profileData()?.username||"YOU";badge.textContent=name+" · LOCAL";item.appendChild(badge);const role=window.JJ_CONTROL?.getBadge?.();if(role){const tag=document.createElement("span");tag.className="jj-role-badge "+role.cls;tag.textContent="["+role.text+"]";item.appendChild(tag);}item.appendChild(document.createTextNode(" "+value));feed.appendChild(item);feed.scrollTop=feed.scrollHeight;input.value="";const status=$("#jj-chat-status");if(status)status.textContent="Local preview only — connect the authenticated lounge server for shared chat.";return;}const send=e.target.querySelector("button");if(send)send.disabled=true;const status=$("#jj-chat-status");try{await window.JJ_API.sendChat(value);input.value="";if(status)status.textContent="Message sent to the lounge.";window.dispatchEvent(new CustomEvent("jj:chatRefresh"));}catch(err){if(status)status.textContent="Message not sent: "+(err.message||"connection error");}finally{if(send)send.disabled=false;}});
 document.addEventListener("click",e=>{if(e.target.id==="jj-drawer-backdrop"||e.target.id==="jj-app"){setDrawer("sidebar",false);setDrawer("chat",false);return;}const drawer=e.target.closest("[data-drawer]");if(drawer){const name=drawer.dataset.drawer;setDrawer(name,!$(name==="sidebar"?"#jj-sidebar":"#jj-chat-panel").classList.contains("jj-drawer-open"));if(drawer.hasAttribute("data-open-floor-activity"))document.querySelector("[data-chat-tab=ai]")?.click();return;}const tab=e.target.closest("[data-chat-tab]");if(tab){document.querySelectorAll("[data-chat-tab]").forEach(x=>x.classList.toggle("active",x===tab));$("#jj-live-chat").hidden=tab.dataset.chatTab!=="live";$("#jj-ai-chat").hidden=tab.dataset.chatTab!=="ai";return;}const all=e.target.closest("[data-view-all]");if(all){document.querySelectorAll("[data-filter]").forEach(b=>b.classList.toggle("active",b.dataset.filter==="All"));if($("#jj-global-search"))$("#jj-global-search").value="";if($("#jj-game-search"))$("#jj-game-search").value="";applyFilters();return;}});
 document.addEventListener("jj:communityRefresh",()=>{if(current==="lounge")window.JJ_COMMUNITY?.refresh?.();});
 document.addEventListener("jj:walletUpdate",()=>{updateWallet();if(current==="pitboss")activityPage();else if(current==="recent-hits")recentHitsPage();else if(current==="casino"){refreshDashboardPanels();refreshServerHits();}else if(current==="cage")cagePage();});
 document.addEventListener("jj:replayUpdate",()=>{if(current==="pitboss")activityPage();});
document.addEventListener("jj:bonusHuntUpdate",()=>{if(current==="casino"){const count=document.querySelector(".jj-bonus-feature .jj-quick-count");if(count)count.textContent=read("jj_bonus_hunt").length;renderCasino();refreshDashboardPanels();}else if(current==="bonus-hunt")bonusPage();});
 $("#jj-vault-button")?.addEventListener("click",()=>navigate("vault"));
 $("#jj-profile-button")?.addEventListener("click",()=>navigate("profile"));
 profileButton();
}
function applyFilters(){
 const query=(($("#jj-global-search")?.value||$("#jj-game-search")?.value)||"").toLowerCase(),filter=$("[data-filter].active")?.dataset.filter||"All";
 const cards=[...document.querySelectorAll("#jj-featured-games .jj-game-card, #jj-casino-lobby .jj-game-card")];
 cards.forEach(c=>{
  const g=games.find(x=>x.id===c.dataset.game);if(!g)return;
  let visible=filter==="All"||g.category===filter||(filter==="Originals"&&g.category==="Slots");
  if(filter==="Favorites")visible=read("jj_favorite_games").includes(g.id);
  if(filter==="Recently Played")visible=read("jj_recent_games").includes(g.id);
  if(filter==="Live Casino")visible=g.status==="live";
  if(query&&!([g.name,g.type,g.description,g.category].join(" ").toLowerCase().includes(query)))visible=false;
  c.hidden=!visible;
 });
 ["#jj-featured-games","#jj-casino-lobby"].forEach((selector,index)=>{
  const grid=$(selector);if(!grid)return;
  const visible=[...grid.querySelectorAll(".jj-game-card")].some(c=>!c.hidden);
  let empty=grid.querySelector(".jj-no-games");
  if(!visible){
   if(!empty){empty=document.createElement("p");empty.className="jj-no-games jj-empty-state";empty.setAttribute("role","status");grid.appendChild(empty);}
   empty.textContent="No games match that search. Try another title or switch the category.";
  }else empty?.remove();
 });
}
function start(){setDrawer("sidebar",false);setDrawer("chat",false);renderNav();navigate("casino");updateWallet();profileButton();bind();refreshServerHits();setInterval(()=>{if(document.visibilityState==="visible"&&(current==="casino"||current==="recent-hits"))refreshServerHits();},30000);console.log("MIDNIGHT LOUNGE PLATFORM SHELL READY");}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();