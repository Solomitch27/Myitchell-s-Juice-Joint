"use strict";
const fs=require("node:fs");
const assert=require("node:assert/strict");
const read=p=>fs.readFileSync(p,"utf8");
const app=read("js/app.js"),games=read("js/games.js"),demo=read("js/demo-slot.js"),wallet=read("js/wallet.js");
const engine=read("js/bio-hazard-engine.js"),multi=read("js/multi-slot-demo.js"),couch=read("js/couch-lock-engine.js");
const css=read("css/style.css"),index=read("index.html");
const soloSymbols=read("assets/symbols/solos-stash.svg"),soloCabinet=read("assets/games/solos-stash.svg"),soloCover=read("assets/covers/solos-stash-cover.svg");
const soloEngine=read("js/solo-stash-engine.js");
const snowballEngine=read("js/snowball-blitz-engine.js");
const snowballArt=read("assets/symbols/snowball-blitz.svg");
const linkedStylesheets=[...index.matchAll(/<link\b[^>]*href=["']([^"']+\.css)(?:\?[^"']*)?["'][^>]*>/gi)].map(match=>match[1]);
for(const stylesheet of linkedStylesheets){
  assert.ok(!read(stylesheet).includes("\\n"),"stylesheet contains a literal escaped newline sequence: "+stylesheet);
}
assert.ok(!linkedStylesheets.includes("css/lounge-atmosphere-lock.css"),"redundant atmosphere lock must not be loaded; later environment rules are authoritative");
assert.ok(!linkedStylesheets.includes("css/lounge-background-correction.css"),"redundant background correction must not be loaded; footer geometry belongs to the final environment stylesheet");
const finalEnvironmentCss=read("css/lounge-final-lock.css");
assert.ok(finalEnvironmentCss.includes("min-height:88px")&&finalEnvironmentCss.includes("padding:22px 18px")&&finalEnvironmentCss.includes("#jj-footer p{margin:4px 0"),"final environment stylesheet must own footer geometry and text spacing");
assert.ok(app.includes("CREATE ACCOUNT")&&app.includes("SIGN IN")&&app.includes("jj-profile-form"),"shared Gamer Tag account form must support registration and sign-in");
assert.ok(!app.includes('#jj-profile-save").onclick'),"profile save must have one submit handler");
for(const id of ["couch-lock","solos-stash","christmas-heist","bio-hazard","snowball-blitz","midnight-blackjack"]){
  assert.ok(fs.existsSync("assets/chips/"+id+".svg"),"missing dedicated lobby chip: "+id);
  assert.ok(games.includes("assets/chips/"+id+".svg"),"game registry must use dedicated chip: "+id);
  if(id==="couch-lock")assert.ok(games.includes("assets/chips/couch-lock.svg?v=dog3"),"Couch Lock lobby must bypass the old clover-chip cache");
}
assert.ok(fs.existsSync("assets/symbols/bio-hazard-symbol-atlas.webp"),"new Bio Hazard 12-symbol 4×3 atlas must exist");
assert.ok(demo.includes("jj-bio-sprite"),"Bio Hazard tiles must render the custom sprite atlas");
assert.ok(demo.includes("testTube:1")&&demo.includes("gasMaskFilter:5")&&demo.includes("containmentCore:9")&&demo.includes("scatter:11"),"Bio Hazard sprite map must cover all 12 custom atlas symbols");
assert.ok(demo.includes("index%4")&&demo.includes("Math.floor(index/4)*50"),"Bio Hazard atlas coordinates must use four columns and three rows");
assert.ok(css.includes("background-size:400% 300%"),"Bio Hazard sprites must use the new 4×3 atlas geometry");
assert.ok(css.includes("#jj-demo-reels .jj-demo-reel-strip{height:100%;gap:0}"),"Bio Hazard settled reel cells must remain square");
assert.ok(css.includes("bio-hazard-symbol-atlas.webp")&&!css.includes("bio-hazard-art-atlas.svg"),"Bio Hazard CSS must use only the new custom art atlas");
assert.ok(css.includes("dedicated finished cabinet pass"),"Bio Hazard cabinet finishing styles must be present");
assert.ok(demo.includes('id="jj-save-hunt"')&&demo.includes('localStorage.setItem("jj_bonus_hunt"'),"Bio Hazard must save directly into the lounge Bonus Hunt queue");
assert.ok(app.includes("jj:bonusHuntUpdate")&&demo.includes("jj:bonusHuntUpdate"),"Bio Hazard and lobby must stay synchronized with the Bonus Hunt queue");
assert.ok(demo.includes("NATURAL RTP ~96.5%")&&demo.includes("BUY MODELS ~96.5%"),"Bio Hazard cabinet must show audited RTP values for both bonus buys");
assert.ok(wallet.includes('type === "BET" || type === "BONUS BUY"'),"Bonus Buy costs must count toward session wager and NET statistics");
assert.ok(wallet.includes("getTotalWagered")&&wallet.includes("jj_demo_total_wagered"),"VIP progression must use a persistent cumulative demo-wager total");
assert.ok(app.includes("refreshDashboardPanels")&&app.includes("jj:walletUpdate"),"lower lounge panels must refresh after wallet and bonus queue events");
assert.ok(index.includes("js/wallet.js?")&&index.includes("js/app.js?"),"wallet and app scripts must be cache-busted");
assert.ok(wallet.includes("resetSession()")&&wallet.includes("startedAt"),"wallet must persist local session identity and reset controls");
assert.ok(app.includes("SESSION CHECK")&&app.includes("RETURN / WAGER")&&app.includes("not certified RTP")&&app.includes("not generated or settled by that server proof"),"PitBoss must display transparent local session metrics and clearly separate seed proofs from game settlement");
assert.ok(wallet.includes("recordReplay(replay)")&&wallet.includes("jj_demo_big_win_replays"),"wallet must retain capped local big-win replay snapshots");
assert.ok(multi.includes("total/wager>=50")&&multi.includes("replaySteps.push")&&multi.includes("function replay(replayId)"),"slot games must capture and replay 50×+ cascade snapshots");
assert.ok(app.includes("BIG WIN REPLAYS")&&app.includes("data-replay-id")&&app.includes("jj:replayUpdate")&&app.includes("JJ_MULTI_DEMOS?.replay"),"PitBoss must expose saved big-win replays and wire their playback action");
assert.ok(css.includes(".jj-replay-row"),"big-win replay archive must have responsive row styling");
assert.ok(app.includes("total tracked demo wagers")&&!app.includes("tiers[tier].rate"),"VIP panel must not display an undefined reward rate");
assert.ok(app.includes("function vipPage()")&&app.includes("function cagePage()")&&app.includes("data-cage-transfer=\"buy\"")&&app.includes("data-cage-transfer=\"cashout\""),"VIP Club and The Cage must expose progression and cashier chip exchange");
assert.ok(app.includes("THE CASHIER • CHIP EXCHANGE")&&app.includes("RECENT TRANSACTIONS")&&!app.slice(app.indexOf("function cagePage()"),app.indexOf("function dashboardPanels()")).includes("BLACKJACK"),"The Cage must be a cashier, not a game/table room");
assert.ok(app.includes("VISIT THE CASHIER")&&app.includes("CHIP EXCHANGE"),"lounge dashboard must route The Cage card to the cashier");
assert.ok(css.includes(".jj-vip-ladder")&&css.includes(".jj-cage-window-grid")&&css.includes(".jj-cage-counter"),"VIP and cashier pages must have responsive premium styling");
assert.ok(app.includes("data-vault-preset")&&app.includes("jj-vault-play-total")&&app.includes("VAULT ACTIVITY"),"Vault must expose quick transfer presets, balance split and transfer activity");
assert.ok(app.includes('wallet.getBalance():wallet.getVault()')&&app.includes("available*Number(percent)/100"),"Vault presets must calculate from the current available balance");
assert.ok(css.includes(".jj-vault-split")&&css.includes(".jj-vault-presets")&&css.includes(".jj-vault-history"),"Vault improvements must have responsive styling");
assert.ok(/js\/app\.js\?v=[^"]+/.test(index)&&/css\/style\.css\?v=[^"]+/.test(index),"cashier app and styles must bypass stale caches");
assert.ok(wallet.includes("getDailyReloadStatus()")&&wallet.includes("claimDailyReload()")&&wallet.includes("jj_cage_daily_reloads"),"Cage must track daily reload claims in local storage");
assert.ok(wallet.includes("remaining: 4-claims")&&wallet.includes("amount: 4000")&&wallet.includes("this.balance === 0")&&wallet.includes("this.balance !== 0"),"Cage reload allowance must be four $4,000 claims per local day and only at zero balance");
assert.ok(app.includes("data-daily-reload")&&app.includes("CLAIM +$4,000")&&app.includes('current==="cage"'),"Cage must expose and refresh the functional daily reload claim");
assert.ok(css.includes(".jj-cage-reload")&&css.includes(".jj-cage-reload-button"),"daily reload panel must have responsive styling");
assert.ok(index.includes("js/app.js?"),"Cage cashier assets must bypass stale caches");
assert.ok(css.includes(".jj-pitboss-session")&&css.includes(".jj-pitboss-metrics"),"PitBoss session panel must have responsive styling");
assert.ok(demo.includes("Engine.playFreeSpins"),"Bio Hazard 100× buy must use the bonus engine");
assert.ok(demo.includes("animateCascades(result.baseSteps,result.board"),"Bio Hazard paid spins must replay their recorded cascade frames and final board");
assert.ok(engine.includes("board:lastBoard"),"bonus engine must return its final board");
assert.ok(multi.includes("jj-multi-reel-strip"),"multi-game slots must use reel strips");
assert.ok(index.includes("js/solo-stash-engine.js")&&index.indexOf("js/solo-stash-engine.js")<index.indexOf("js/multi-slot-demo.js"),"Solo's Stash math engine must load before the multi-slot UI");
assert.ok(index.includes("js/snowball-blitz-engine.js")&&index.indexOf("js/snowball-blitz-engine.js")<index.indexOf("js/multi-slot-demo.js"),"Snowball Blitz math engine must load before the shared slot UI");
assert.ok(snowballEngine.includes("function evaluateBoard")&&snowballEngine.includes("function simulate")&&snowballEngine.includes("RETRIGGER_SPINS"),"Snowball Blitz must use a separately tested engine with deterministic simulation and retriggers");
assert.ok(multi.includes("window.SNOWBALL_BLITZ_ENGINE.evaluateBoard")&&multi.includes("snowball-blitz")&&multi.includes("snowflake"),"Snowball Blitz UI must use its tested math engine and scatter feature");
assert.ok(multi.includes("snowball-blitz-enchanted-ice-slot-frame-1-.webp")&&css.includes(".jj-multi-window[data-game=\"snowball-blitz\"] .jj-couch-cabinet-art"),"Snowball Blitz must use the supplied enchanted-ice cabinet artwork");
assert.ok(fs.existsSync("assets/optimized/snowball-blitz-frostbound-fortune.webp"),"Snowball Blitz original Frostbound Fortune art must remain in the release assets");
assert.ok(snowballArt.includes('id="snowflake"')&&snowballArt.includes('id="blizzard"')&&snowballArt.includes('id="snowball"'),"Snowball Blitz must use custom winter symbol artwork");
assert.ok(games.includes('id: "snowball-blitz"')&&games.includes("rows: 3,\n    cols: 5")&&games.includes('status: "live"'),"Snowball Blitz must be registered as a live 5x3 game after verification");
assert.ok(fs.existsSync("tools/snowball-blitz-engine.test.js")&&fs.existsSync("tools/snowball-blitz-visual-check.cjs"),"Snowball Blitz engine and browser QA tests must exist");
assert.ok(soloEngine.includes("function evaluateBoard")&&soloEngine.includes("function simulate"),"Solo's Stash must use its tested math engine");
assert.ok(soloEngine.includes("papers:.235")&&soloEngine.includes("scatter:.015"),"Solo's Stash must use calibrated weighted symbol probabilities");
assert.ok(multi.includes("window.SOLO_STASH_ENGINE.evaluateBoard(board,wager)"),"Solo's Stash UI must resolve wins through the math engine");
assert.ok(multi.includes("freeSpinWager=wager")&&multi.includes("isFreeSpin&&freeSpinWager>0?freeSpinWager"),"Solo's Stash Free Spins must retain the triggering wager");
assert.ok(multi.includes("featureLocked")&&multi.includes("#jj-multi-ante"),"Solo's Stash must lock bet and ante controls during Free Spins");
assert.ok(multi.includes("Free Spins are already running. Auto spins can resume after the feature.")&&multi.includes("[data-auto]"),"Solo's Stash must prevent auto-spin from interrupting Free Spins");
assert.ok(multi.includes("freeSpinsRemaining>0&&!isFreeSpin")&&multi.includes("freeSpinsRemaining===0)spin()"),"Solo's Stash must guard direct and keyboard spins during Free Spins");
assert.ok(multi.includes('["solos-stash","snowball-blitz"].includes(active?.id)&&freeSpinsRemaining>0')&&multi.includes("LET THE CURRENT SPIN OR FREE SPINS FEATURE FINISH BEFORE LEAVING."),"Solo's Stash and Snowball Blitz must keep their cabinets open until Free Spins settle");

const soloSymbolIds=["papers","grinder","ashtray","lighter","seal","bud","bullion","safe","reserve","wild","scatter"];
for(const id of soloSymbolIds)assert.ok(soloSymbols.includes('<symbol id="'+id+'"'),"Solo's Stash custom symbol must exist: "+id);
assert.ok(!soloSymbols.includes('id="crown"')&&!soloSymbols.includes('id="seven"')&&!soloSymbols.includes('id="dice"'),"Solo's Stash must not fall back to generic casino filler symbols");
assert.ok(multi.includes('freeSpinsAward:10')&&multi.includes('retriggerAward:5'),"Solo's Stash Scatter must award and retrigger Free Spins");
assert.ok(multi.includes('freeSpinsRemaining+=awarded'),"Solo's Stash must bank Scatter Free Spins");
assert.ok(multi.includes('if(!isFreeSpin){wagered+=wager;w.balance-=wager;'),"Solo's Stash Free Spins must not deduct another wager");
assert.ok(multi.includes('"solos-stash":500'),"Solo's Stash maximum win cap must remain 500x");
assert.ok(games.includes('assets/covers/solos-stash-cover.svg?v=reserve-cover1'),"Solo's Stash lobby card must use the square emerald reserve cover");
assert.ok(soloCabinet.includes('viewBox="0 0 1200 650"')&&soloCabinet.includes('id="glass"')&&soloCabinet.includes('width="796"'),"Solo's Stash cabinet must provide a clean framed reel window and emerald reserve accents");
assert.ok(soloCover.includes("SOLO'S STASH")&&soloCover.includes("PRIVATE RESERVE"),"Solo's Stash cover artwork must identify the private reserve");
assert.ok(/\.jj-multi-reel-strip\{[^}]*height:100%/.test(css),"static reel strips must remain one screen tall");
assert.ok(/\.jj-multi-reel-strip\.jj-column-spinning\{height:400%/.test(css),"only animated reel strips may use four-screen height");
assert.ok(/\.jj-multi-window\[data-game="couch-lock"\] \.jj-multi-reels\{[^}]*aspect-ratio:1;/.test(css),"Couch Lock 7x7 reel grid must be square");
assert.ok(/\.jj-multi-window\[data-game="couch-lock"\] \.jj-multi-reel-column\{[^}]*aspect-ratio:auto;[^}]*height:100%/.test(css),"Couch Lock reel columns must fill the square grid");
assert.ok(css.includes(".jj-multi-window[data-game=\"couch-lock\"] .jj-multi-reel-strip{gap:clamp(3px,.55vw,7px)}"),"Couch Lock reel row gaps must match column gaps");
assert.ok(css.includes("grid-template-columns:minmax(0,1fr) 340px"),"Desktop Couch Lock cabinet must place controls beside the reels");
assert.ok(css.includes("width:min(100%,35dvh,380px)"),"Mobile Couch Lock cabinet must scale the reel area to the viewport");
assert.ok(index.includes("js/couch-lock-engine.js"),"Couch Lock math engine must load before the slot UI");
assert.ok(multi.includes("COUCH_LOCK_MATH.createRound"),"Couch Lock must resolve a complete round before visual playback");
assert.ok(multi.includes('classList.add("jj-tumble-drop")'),"Couch Lock cascades must animate falling symbols");
assert.ok(multi.includes('id="jj-multi-sound"')&&multi.includes("function playSound(kind)"),"Couch Lock must provide optional sound controls");
assert.ok(multi.includes('e.code==="Space"'),"Couch Lock must support keyboard spin");
assert.ok(multi.includes("window.confirm("),"Couch Lock autoplay must require confirmation");
assert.ok(multi.includes('$("#jj-multi-turbo").textContent="TURBO OFF"'),"game switches must reset the turbo control state");
assert.ok(couch.includes("findClusters")&&couch.includes("nextBoard"),"Couch Lock engine must return cluster and tumble events");
assert.ok(multi.includes("win.dataset.game=id"),"cabinet must set game-specific styling identity");
assert.ok(multi.includes("Four or more Gift symbols trigger Hold & Win")&&multi.includes("each new gift resets the respin counter"),"Christmas Heist description must match its implemented Hold & Win feature");
assert.ok(css.includes("@keyframes jj-column-spin"),"reels must use column motion");
assert.ok(css.includes(".jj-multi-reel-strip.jj-column-spinning{")&&css.includes("height:400%"),"Couch Lock animated strips must retain their four-screen spin height");
assert.ok(css.includes(".jj-multi-reels.jj-tumble-drop .jj-multi-reel-strip>.jj-multi-cell{")&&css.includes("animation:jj-tumble-drop .38s ease-out!important"),"Couch Lock tumble cells must actually animate after each cascade");
assert.ok(css.includes("prefers-reduced-motion:reduce"),"reduced-motion support must exist");
assert.ok(css.includes('#jj-multi-cabinet .jj-multi-window:not([data-game="couch-lock"])'),"Solo and Christmas must have shared cabinet styling");
assert.ok(/css\/style\.css\?v=[^"]+/.test(index),"responsive lounge styles must bypass stale caches");
assert.ok(index.includes("js/multi-slot-demo.js?"),"Couch Lock input and sound script must bypass stale caches");
assert.ok(read("js/games.js").includes('id: "midnight-blackjack"')&&read("js/games.js").includes("featured: true"),"Midnight Blackjack must remain in the six-game lobby registry");
assert.ok(read("js/app.js").includes("slice(0,3)")&&read("js/app.js").includes('"midnight-blackjack"'),"featured floor must rotate three picks while the full lobby retains all six games");
assert.ok(read("js/app.js").includes("VIP CLUB · LOCAL DEMO"),"homepage VIP shortcut must not imply browser-only wager progress is verified account status");
assert.ok(read("js/app.js").includes("LOCAL DEMO PROGRESS · NOT ACCOUNT VIP")&&read("js/app.js").includes("jj-vip-verified-bets")&&read("js/app.js").includes("SETTLEMENT NOT CONNECTED"),"VIP must separate local demo progression from verified account rewards");
assert.ok(read("js/app.js").includes("data-refresh-hit-feed")&&read("js/app.js").includes("refreshServerHits().finally"),"Recent Hits must expose a working server-feed refresh control");
assert.ok(read("css/destination-experiences.css").includes(".jj-vip-server-panel")&&read("css/destination-experiences.css").includes(".jj-hit-refresh"),"VIP transparency and hit-feed refresh controls must be styled");
assert.ok(read("js/app.js").includes("function dashboardPanels()")&&read("js/app.js").includes("RECENT HITS")&&read("js/app.js").includes("VIP CLUB")&&read("js/app.js").includes("function recentHitsPage()"),"lounge floor must render VIP, Cage and clickable Recent Hits with a full hit page");
assert.ok(read("js/app.js").includes("jj-quick-count")&&read("js/app.js").includes("♛")&&!read("js/app.js").includes("jj-panel-bonus"),"Bonus Hunt must have one crown/count shortcut and no duplicate lower panel");
assert.ok(read("js/app.js").includes("jj-cage-open-vault")&&!read("js/navigation.js").includes('target: "vault"'),"Vault must be accessed from inside The Cage rather than a separate main navigation location");
assert.ok(css.includes("jj-vip-track")||read("css/style.css").includes("jj-vip-track"),"VIP progress track styles must exist");
assert.ok(read("js/app.js").includes("THREE SPOTS · ROTATING FLOOR PICKS")&&read("js/app.js").includes("id=\"jj-casino-lobby\"")&&read("js/app.js").includes("jj-full-floor"),"home must show three rotating featured picks plus the complete six-game casino lobby");
assert.ok(css.includes("grid-template-columns:repeat(3,minmax(0,1fr))"),"desktop featured lobby must use a balanced three-column grid");
assert.ok(!multi.includes("jj-couch-mascot")&&!multi.includes("assets/chips/couch-lock.svg"),"Couch Lock cabinet header must not inject the SVG bulldog chip");
assert.ok(multi.includes("jj-couch-cabinet-art")&&multi.includes("couch-lock-cabinet.png"),"Couch Lock must use the supplied cabinet art as the responsive game surround");
assert.ok(css.includes(".jj-couch-cabinet-art")&&css.includes("object-fit:cover"),"Couch Lock must use its supplied cabinet art responsively without stretching on mobile");

const cabinetArtwork=read("assets/games/couch-lock.svg");
const dogStart=cabinetArtwork.indexOf('<symbol id="dog" viewBox="0 0 220 240">');
const dogEnd=cabinetArtwork.indexOf("</symbol>",dogStart)+9;
const originalDog=dogStart>=0&&dogEnd>dogStart?cabinetArtwork.slice(dogStart,dogEnd):"";
assert.ok(originalDog,"original crowned dog must exist in the approved Couch Lock cabinet artwork");
assert.ok(read("assets/mascots/couch-lock-bulldog.svg").includes(originalDog),"cabinet mascot must reuse the original crowned dog artwork, not a redraw");
assert.ok(read("assets/chips/couch-lock.svg").includes(originalDog),"lobby chip must reuse the exact same crowned dog artwork as the cabinet");
assert.ok(!multi.includes('assets/chips/couch-lock.svg?v=dog3'),"Couch Lock game header must not render the SVG dog medallion");


assert.ok(app.includes("WELCOME TO THE <em>MIDNIGHT LOUNGE</em>")&&app.includes("jj-category-tabs")&&app.includes('data-filter="Recently Played"'),"home lobby must restore its branded welcome hero and game discovery filters");
assert.ok(css.includes("assets/lounge/midnight-lounge-hero.svg")&&css.includes(".jj-hero-stamp")&&css.includes(".jj-compact-wallet")&&css.includes("background:linear-gradient(145deg,#203b2d,#14241c)"),"lobby must use the approved lounge hero art, rich cards and green wallet treatment");
assert.ok(css.includes("#jj-mobile-nav{position:fixed!important")&&css.includes("bottom:0;display:flex!important")&&css.includes("#jj-top-nav{display:flex!important"),"desktop top navigation and persistent mobile bottom navigation must be visible");
assert.ok(css.includes("#jj-featured-games{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important")&&css.includes("#jj-featured-games .jj-game-info{display:flex!important"),"game cards must show artwork, title, details and actions instead of tiny cropped squares");

assert.ok(app.includes("accountRegister")&&app.includes("accountLogin")&&read("js/lounge-api.js").includes("/account/register"),"Gamer Tag account registration and login must use the server API");
assert.ok(read("backend/worker.js").includes("/events/code/claim")&&read("backend/worker.js").includes("/events/rain/claim")&&read("backend/worker.js").includes("/events/bounty/award"),"server-side stream event claims and awards must exist");
console.log("Site smoke checks passed: shared profile, game chips, Bio Hazard atlas/bonus, Couch Lock math, animation, audio, controls, cabinet routing, and reel motion.");

assert.ok(index.includes("myitchell-s-juice-joint-logo.webp")&&index.includes("welcome-to-the-juice-joint.webp")&&app.includes('id="jj-lounge-banner"')&&app.includes('class="jj-hero-cta"')&&app.includes("EXPLORE THE FLOOR"),"optimized lounge logo, welcome artwork and casino hero CTA must remain wired");
const shellCss=read("css/lounge-reference-correction.css");
assert.ok(shellCss.includes("moody-luxurious-speakeasy-lounge.webp")&&shellCss.includes("welcome-to-the-juice-joint.webp")&&!shellCss.includes("midnight-juice-joint-casino-lounge"),"optimized speakeasy photo is the page environment; replica screenshot is reference-only");
assert.ok(shellCss.includes("#jj-footer")&&shellCss.includes("#jj-main{background:transparent"),"footer and main must preserve one continuous lounge environment");
assert.ok(index.includes('id="jj-global-search"')&&index.includes('data-drawer="sidebar"')&&index.includes('data-drawer="chat"'),"compact header search and mobile drawer toggles must exist");
assert.ok(index.includes('id="jj-wallet-balance"')&&index.includes('id="jj-profile-button"')&&index.includes('data-section="cage"'),"live wallet and existing profile navigation must remain wired");
assert.ok(app.includes("function compactHomeFeatures()")&&app.includes("YOUR JUICE JOINT WALLET")&&app.includes("VIP CLUB")&&app.includes("SPORTSBOOK"),"wallet, VIP and sportsbook shortcuts must render after featured games");
assert.ok(app.includes("function compactHomeFeatures()")&&app.includes("YOUR JUICE JOINT WALLET")&&app.includes("VIP CLUB")&&app.includes("SPORTSBOOK"),"compact homepage feature cards must render after featured games");
assert.ok(app.includes("data-chat-tab")&&app.includes("jj-global-search")&&app.includes("function setDrawer"),"chat tabs, global search and mobile drawers must be wired");

assert.ok(read("js/navigation.js").includes("Live Casino")&&read("js/navigation.js").includes("Pitboss 27")&&read("js/navigation.js").includes("Promotions")&&!read("js/navigation.js").includes('target: "vault"'),"sidebar must keep one route per destination and route Vault access through The Cage");
assert.ok(css.includes("#jj-header .jj-wallet-display{display:flex;flex-direction:column"),"mobile header must retain the live balance pill");

assert.ok(app.includes('badge.textContent=name+" · LOCAL"')&&index.includes('placeholder="Write a message..."')&&index.includes('<textarea rows="2"')&&!index.includes('aria-label="Write a message" disabled'),"chat composer must accept clearly local-only preview messages");
assert.ok(app.includes('class="jj-profile-initial"')&&app.includes('class="jj-profile-crest"'),"profile control must retain its uploaded crest and account initial");

assert.ok(css.includes("#jj-sidebar{display:flex!important;flex-direction:column!important;position:fixed!important")&&css.includes("#jj-chat-panel{display:flex!important;flex-direction:column!important;position:fixed!important")&&css.includes("#jj-sidebar.jj-drawer-open{transform:translateX(0)!important}")&&css.includes("#jj-chat-panel.jj-drawer-open{transform:translateX(0)!important}"),"mobile drawers must slide in from the sides");

assert.ok(css.includes("@media (min-width: 768px)")&&css.includes("grid-template-columns:200px minmax(0,1fr) 260px")&&css.includes("#jj-sidebar{grid-column:1!important;grid-row:2!important;display:flex!important")&&css.includes("#jj-chat-panel{grid-column:3!important;grid-row:2!important;display:flex!important"),"tablet and desktop must use the visible three-column frame");

assert.ok(read("js/control-panel.js").includes("JJ_API.streamAccess()")&&read("js/control-panel.js").includes("serverRole!==which"),"connected PitBoss unlock must verify the matching server Host/Mod role");
assert.ok(read("js/lounge-api.js").includes('streamAccess: () => request("/stream/access")')&&(read("js/lounge-api.js").match(/streamAccess: \(\) => request\("\/stream\/access"\)/g)||[]).length===1,"stream role API wrapper must be unique");

assert.ok(read("js/lounge-api.js").includes('changePin: (currentPin,newPin) => request("/account/pin/change"')&&read("backend/worker.js").includes('p==="/account/pin/change"'),"authenticated account PIN change endpoint and API wrapper must exist");
assert.ok(app.includes("CHANGE PIN & SIGN OUT OTHER DEVICES")&&app.includes("PIN CHANGED"),"signed-in profile must expose account PIN change and session revocation");

const walletLedger=read("backend/migrations/006-wallet-settlement-ledger.sql");
const backendDocs=read("docs/connected-lounge-backend.md");
assert.ok(walletLedger.includes("CREATE TABLE IF NOT EXISTS wallet_operations")&&walletLedger.includes("idempotency_key TEXT PRIMARY KEY"),"wallet ledger must enforce unique idempotency keys");
assert.ok(walletLedger.includes("amount_cents INTEGER")&&walletLedger.includes("CHECK(amount_cents <> 0)"),"wallet mutations must use signed integer cents");
assert.ok(walletLedger.includes("CREATE TABLE IF NOT EXISTS game_round_settlements")&&walletLedger.includes("UNIQUE(fair_session_id,nonce)")&&walletLedger.includes("idempotency_key TEXT NOT NULL UNIQUE"),"round ledger must prevent duplicate nonce and request settlement");
assert.ok(walletLedger.includes("CHECK(wager_cents > 0)")&&walletLedger.includes("CHECK(payout_cents >= 0)")&&walletLedger.includes("json_valid(settlement_json)"),"settled round records must validate amounts and JSON payloads");
assert.ok(backendDocs.includes("This is a data-layer foundation, not an activated settlement service")&&backendDocs.includes("existing `POST /api/round` still returns a seed-derived HMAC digest"),"backend docs must clearly disclose that server settlement is not active");
console.log("Wallet ledger schema checks passed: idempotency, integer-cent accounting, unique fair-session nonces, and honest settlement status.");

const accountApi=read("js/lounge-api.js"),accountApp=read("js/app.js"),accountWorker=read("backend/worker.js"),accountCss=read("css/account-history.css"),accountIndex=read("index.html");
assert.ok(accountWorker.includes('p==="/wallet/history"')&&accountWorker.includes('if(!u.account)return out({error:"ACCOUNT_SESSION_REQUIRED"},403)'),"wallet history must require a Gamer Tag account session");
assert.ok(accountWorker.includes("FROM wallet_operations WHERE player_id=?")&&accountWorker.includes("FROM game_round_settlements WHERE player_id=?"),"history must be scoped to the authenticated player's server ledger and settled rounds");
assert.ok(accountApi.includes('walletHistory: () => request("/wallet/history")'),"frontend API must expose authenticated server wallet history");
assert.ok(accountApp.includes("SERVER ACCOUNT ACTIVITY")&&accountApp.includes("loadServerHistory")&&accountApp.includes("Local demo spins are not included"),"profile must label server history separately from local demo spins");
assert.ok(accountCss.includes(".jj-server-history-row")&&accountIndex.includes("css/account-history.css"),"server activity ledger must load its responsive styling");
console.log("Server account history checks passed: account auth, per-player scoping, API bridge, honest demo separation, and responsive UI.");

const streamWorker=read("backend/worker.js");
for(const route of ['p==="/events/code/claim"','p==="/events/rain/claim"']){
 const at=streamWorker.indexOf(route);
 assert.ok(at>=0,"missing stream credit claim route "+route);
 const end=streamWorker.indexOf('  if(req.method===',at+20),body=streamWorker.slice(at,end>0?end:at+5000);
 assert.ok(body.includes("env.DB.batch([")&&body.includes("wallet_operations")&&body.includes("'bonus_credit','completed'"),"stream credit claims must atomically record a completed wallet operation");
 assert.ok(body.includes("NOT EXISTS(SELECT 1 FROM stream_")&&body.includes("claimed_at=?"),"stream credit claims must guard duplicate claims with a unique claim marker");
}
assert.ok(streamWorker.includes('const key="stream-code:"+d.id+":"+u.id')&&streamWorker.includes('const key="stream-rain:"+drop.id+":"+u.id'),"stream credit operations must use deterministic per-player event idempotency keys");
assert.ok(streamWorker.includes('Math.round(d.amount*100)')&&streamWorker.includes('Math.round(drop.amount*100)'),"stream credit operations must record integer cents");
console.log("Stream credit ledger checks passed: batched claims, per-player idempotency, and integer-cent accounting.");

const tipWorker=read("backend/worker.js"),tipApi=read("js/lounge-api.js"),tipCommunity=read("js/lounge-community.js"),tipMigration=read("backend/migrations/007-idempotent-player-tips.sql");
const tipAt=tipWorker.indexOf('p==="/tip"'),tipEnd=tipWorker.indexOf('if(req.method===',tipAt+30),tipRoute=tipWorker.slice(tipAt,tipEnd);
assert.ok(tipRoute.includes("if(!u.account)")&&tipRoute.includes("tip_transfers")&&tipRoute.includes("env.DB.batch(["),"tips must require an account session and use one D1 batch");
assert.ok(tipRoute.includes("ROUND(credits*100)>=?")&&tipRoute.includes("credits=credits-(?/100.0)")&&tipRoute.includes("credits=credits+(?/100.0)"),"tip batch must guard sender funds and debit/credit in cents");
assert.ok(tipRoute.includes("wallet_operations")&&tipRoute.includes('key+":sender"')&&tipRoute.includes('key+":recipient"'),"both sides of a tip must receive matching wallet history operations");
assert.ok(tipRoute.includes("IDEMPOTENCY_KEY_REUSED")&&tipRoute.includes("replayed:true"),"tip retries must return prior success and reject key reuse with different details");
assert.ok(tipRoute.includes("claimToken=rand(16)")&&tipRoute.includes("claim_token=?"),"every balance and ledger mutation must be guarded by this attempt unique claim token");
assert.ok(tipApi.includes("tip: (to, amount, idempotencyKey)")&&tipCommunity.includes("pendingTip={signature,key:"),"frontend must retain a retry key for the same intended transfer");
assert.ok(tipMigration.includes("CREATE TABLE IF NOT EXISTS tip_transfers")&&tipMigration.includes("CHECK(sender_id <> recipient_id)")&&tipMigration.includes("amount_cents INTEGER NOT NULL CHECK(amount_cents > 0)"),"tip transfer table must enforce unique keys, positive cents and no self-tips");
console.log("Player tip settlement checks passed: atomic paired balances, account auth, retry idempotency and paired wallet history.");

const vaultWorker=read("backend/worker.js"),vaultApi=read("js/lounge-api.js"),vaultApp=read("js/app.js"),vaultMigration=read("backend/migrations/008-idempotent-vault-transfers.sql");
const vaultAt=vaultWorker.indexOf('p==="/vault/transfer"'),vaultEnd=vaultWorker.indexOf('if(req.method===',vaultAt+35),vaultRoute=vaultWorker.slice(vaultAt,vaultEnd);
assert.ok(vaultRoute.includes("if(!u.account)")&&vaultRoute.includes("env.DB.batch(["),"server Vault transfers must require account auth and execute as one D1 batch");
assert.ok(vaultRoute.includes("vault_transfers")&&vaultRoute.includes("claim_token=?")&&vaultRoute.includes("wallet_operations"),"Vault transfer must be uniquely claimed and recorded in wallet history");
assert.ok(vaultRoute.includes("vault_lock_until<=?")&&vaultRoute.includes("ROUND(credits*100)>=?")&&vaultRoute.includes("ROUND(vault*100)>=?"),"Vault transfer must check active funds and the five-minute withdrawal lock");
assert.ok(vaultRoute.includes("IDEMPOTENCY_KEY_REUSED")&&vaultRoute.includes("replayed:true"),"Vault retries must return the prior result without moving credits twice");
assert.ok(vaultApi.includes("vaultTransfer: (direction,amount,idempotencyKey)")&&vaultApp.includes("pendingVaultTransfer={signature,key:"),"Vault UI must retain a retry key for an unchanged transfer");
assert.ok(vaultMigration.includes("CREATE TABLE IF NOT EXISTS vault_transfers")&&vaultMigration.includes("claim_token TEXT NOT NULL UNIQUE")&&vaultMigration.includes("amount_cents INTEGER NOT NULL CHECK(amount_cents > 0)"),"Vault migration must enforce unique requests and positive integer cents");
console.log("Vault transfer ledger checks passed: atomic play/vault movement, lock validation, retry safety and history.");

const rainWorker=read("backend/worker.js"),rainApi=read("js/lounge-api.js"),rainCommunity=read("js/lounge-community.js"),rainMigration=read("backend/migrations/009-idempotent-community-rain.sql");
const rainAt=rainWorker.indexOf('p==="/rain"'),rainEnd=rainWorker.indexOf('if(req.method===',rainAt+25),rainRoute=rainWorker.slice(rainAt,rainEnd);
assert.ok(rainRoute.includes("if(!u.account)")&&rainRoute.includes("env.DB.batch(batch)"),"community Rain must require a shared account and one atomic D1 batch");
assert.ok(rainRoute.includes("rain_transfers")&&rainRoute.includes("claim_token=?")&&rainRoute.includes("wallet_operations"),"Rain must claim one unique transfer and ledger every side");
assert.ok(rainRoute.includes("IDEMPOTENCY_KEY_REUSED")&&rainRoute.includes("replayed:true")&&rainRoute.indexOf("const prior=await")<rainRoute.indexOf("const people=await"),"Rain retries must not distribute twice and altered payload reuse must fail");
assert.ok(rainRoute.includes("ROUND(credits*100)>=?")&&rainRoute.includes("eachCents=Math.floor(cents/people.results.length)")&&rainRoute.includes("requested_cents"),"Rain must guard sender funds and distribute whole cents without overspending");
assert.ok(rainApi.includes("rain: (amount, recipients, idempotencyKey)")&&rainCommunity.includes("pendingRain={signature,key:")&&rainCommunity.includes("Retry the same amount"),"Rain UI must preserve its retry key after an uncertain network result");
assert.ok(rainMigration.includes("CREATE TABLE IF NOT EXISTS rain_transfers")&&rainMigration.includes("claim_token TEXT NOT NULL UNIQUE")&&rainMigration.includes("json_valid(recipient_ids_json)")&&rainMigration.includes("recipient_count BETWEEN 1 AND 50"),"Rain migration must constrain unique claims and recorded recipients");
console.log("Community Rain checks passed: atomic distribution, sender guard, recipient ledger, integer-cent allocation and safe retries.");

const raffleWorker=read("backend/worker.js"),raffleApi=read("js/lounge-api.js"),raffleControl=read("js/control-panel.js"),raffleMigration=read("backend/migrations/010-auditable-raffle-draws.sql");
const raffleAt=raffleWorker.indexOf('p==="/events/raffle/draw"'),raffleEnd=raffleWorker.indexOf('return out({error:"NOT_FOUND"},404);',raffleAt),raffleRoute=raffleWorker.slice(raffleAt,raffleEnd);
const raffleGetAt=raffleWorker.indexOf('p==="/raffle"'),raffleGetEnd=raffleWorker.indexOf('if(req.method==="GET"&&p==="/bounties")',raffleGetAt),raffleGet=raffleWorker.slice(raffleGetAt,raffleGetEnd);
assert.ok(raffleRoute.includes("await requireStream")&&raffleRoute.includes("closes_at<=?"),"raffle draw must be role-gated and only occur after close");
assert.ok(raffleRoute.includes("crypto.getRandomValues")&&raffleRoute.includes("ceiling")&&raffleRoute.includes("ticketRoll"),"raffle selection must use server randomness with unbiased bounded sampling");
assert.ok(raffleRoute.includes("env.DB.batch([")&&raffleRoute.includes("claim_token=?")&&raffleRoute.includes("raffle_draws")&&raffleRoute.includes("RAFFLE_DRAW_TRANSACTION_FAILED"),"raffle close, prize and audit record must be one guarded D1 batch with duplicate-race recovery");
assert.ok(raffleRoute.includes("prizeCents>100000000")&&raffleRoute.includes("Number.isSafeInteger(prizeCents)"),"raffle prize must be bounded and represented as safe integer cents");
assert.ok(raffleRoute.includes("wallet_operations")&&raffleRoute.includes("raffle_prize"),"raffle prize must be written to server wallet history");
assert.ok(raffleRoute.includes("IDEMPOTENCY_KEY_REUSED")&&raffleRoute.includes("replayed:true"),"raffle draw retries must return the original winner without a second prize");
assert.ok(raffleGet.includes("draw_ready")&&raffleGet.includes("my_tickets"),"raffle list must expose closed draw-ready status and per-raffle ticket counts");
assert.ok(raffleApi.includes("drawRaffle: (raffleId,prize,idempotencyKey)")&&raffleControl.includes("__jjPendingRaffleDraw")&&raffleControl.includes("draw_ready"),"PitBoss raffle UI must retain retry key and select only a closed raffle");
assert.ok(raffleMigration.includes("raffle_id INTEGER NOT NULL UNIQUE")&&raffleMigration.includes("ticket_roll INTEGER NOT NULL CHECK(ticket_roll >= 0 AND ticket_roll < total_tickets)")&&raffleMigration.includes("claim_token TEXT NOT NULL UNIQUE"),"raffle migration must enforce one draw and preserve ticket roll proof");
console.log("Golden Ticket checks passed: closed-only draw, unbiased server selection, atomic prize, audit row and safe retry.");

const hitWorker=read("backend/worker.js"),hitApp=read("js/app.js"),hitCss=read("css/account-history.css");
const hitAt=hitWorker.indexOf('p==="/hits"'),hitEnd=hitWorker.indexOf('if(req.method==="GET"&&p==="/raffle")',hitAt),hitRoute=hitWorker.slice(hitAt,hitEnd);
assert.ok(hitRoute.includes("JOIN players p")&&hitRoute.includes("p.display_name AS gamer_tag"),"shared hit feed must show a public Gamer Tag with each server hit");
assert.ok(hitRoute.includes("h.id")&&hitRoute.includes("h.game_name")&&hitRoute.includes("h.multiplier")&&hitRoute.includes("h.win")&&hitRoute.includes("ORDER BY h.id DESC LIMIT 50"),"shared hit feed must return newest compact hit metadata");
assert.ok(!hitRoute.includes("replay_json"),"public hit feed must not expose unverified replay payloads");
assert.ok(hitApp.includes("refreshServerHits")&&hitApp.includes("jj-live-hit-ticker")&&hitApp.includes("jj-server-hit-list"),"lounge dashboard and Recent Hits page must render the server hit feed");
assert.ok(hitApp.includes("PRIVATE TO THIS DEVICE")&&hitApp.includes("SHARED LOUNGE FEED")&&hitApp.includes("data-replay-id"),"local demo wins and replay controls must remain clearly separated from shared hits");
assert.ok(hitApp.includes('document.visibilityState==="visible"')&&hitCss.includes(".jj-live-hit-ticker")&&hitCss.includes(".jj-replay-row"),"hit ticker must refresh while visible and replay rows must be responsive");
console.log("Recent Hits and replay UI checks passed: sanitized shared feed, local/server separation, refresh and responsive replay archive.");

const socialWorker=read("backend/worker.js"),socialChat=read("js/lounge-chat.js"),socialApi=read("js/lounge-api.js"),socialCss=read("css/lounge-chat.css");
const presenceAt=socialWorker.indexOf('req.method==="GET"&&p==="/presence"'),presenceEnd=socialWorker.indexOf('p==="/hits"',presenceAt),presenceRoute=socialWorker.slice(presenceAt,presenceEnd);
assert.ok(presenceRoute.includes("last_seen>?")&&presenceRoute.includes("COUNT(*) AS online")&&presenceRoute.includes("LIMIT 8"),"presence endpoint must expose recently active named players and a bounded roster");
assert.ok(socialWorker.includes("CHAT_SLOW_MODE")&&socialWorker.includes("now-30000")&&socialWorker.includes("now-1500"),"shared chat must enforce server-side flood protection");
assert.ok(socialApi.includes('chatPresence: () => request("/presence")'),"API bridge must expose authenticated presence snapshot");
assert.ok(socialChat.includes("refreshPresence")&&socialChat.includes("jj-chat-presence")&&socialChat.includes("visibilitychange"),"chat panel must refresh live presence and handle returning to the tab");
assert.ok(socialChat.includes("jj-chat-tier")&&socialChat.includes('["obsidian","platinum","gold","silver"]'),"VIP tier identities must render from server-provided tiers");
assert.ok(socialCss.includes(".jj-presence-player.obsidian")&&socialCss.includes(".jj-presence-player.gold")&&socialCss.includes("@media(max-width:520px)"),"presence and VIP identities must have tier-specific mobile styling");
console.log("Lounge social checks passed: bounded online roster, server slow mode, live presence refresh and VIP identity styling.");

assert.ok(app.includes("function sportsPage()")&&app.includes("SPORTS CATEGORIES")&&app.includes("NO BETS ACCEPTED"),"Sportsbook must have a designed destination and must not imply unconnected odds or bet settlement.");
assert.ok(app.includes("function liveCasinoPage()")&&app.includes("TABLE COLLECTION")&&app.includes("LIVE PROVIDER NOT CONNECTED"),"Live Casino must have a designed room directory with honest provider status.");
assert.ok(app.includes("function promotionsPage()")&&app.includes("YOUR PERSONAL QUEUE")&&app.includes("PROMOTION ENGINE NOT ACTIVE"),"Promotions must combine the offer board and saved hunt queue without pretending rewards are active.");
assert.ok(!app.includes('placeholder("LIVE CASINO"')&&!app.includes('placeholder("SPORTSBOOK"'),"Sportsbook and Live Casino must no longer render generic placeholder pages.");
assert.ok(index.includes("destination-experiences.css?v=20261222-vip-hitboard2"),"destination experience styles must be cache-busted and loaded.");

const loungeCommunity=read("js/lounge-community.js"),loungeCommunityCss=read("css/lounge-community.css");
assert.ok(loungeCommunity.includes("THE HOUSE REGULARS")&&loungeCommunity.includes("100 fictional house characters"),"Lounge destination must explain the 100-character house simulation.");
assert.ok(loungeCommunity.includes("NOT LIVE CUSTOMERS")&&loungeCommunity.includes("data-open-floor-activity"),"simulated house activity must be clearly separated from real customer presence and offer a route to its chat tab.");
assert.ok(loungeCommunityCss.includes(".jj-house-floor-card")&&loungeCommunityCss.includes("@media(max-width:760px)"),"house activity feature must have responsive destination styling.");
console.log("Lounge destination checks passed: real community actions remain distinct from the 100-character simulated house floor.");

assert.ok(app.includes('drawer.hasAttribute("data-open-floor-activity")')&&app.includes('document.querySelector("[data-chat-tab=ai]")?.click()'),"Lounge floor activity shortcut must open the chat drawer directly on its house activity tab.");

const pitbossProof=read("js/pitboss.js"),pitbossApi=read("js/lounge-api.js"),pitbossApp=read("js/app.js");
assert.ok(pitbossApi.includes('fairRound: () => request("/round",{method:"POST",body:{}})'),"PitBoss must expose the authenticated server HMAC test-vector endpoint");
assert.ok(pitbossProof.includes("GENERATE TEST PROOF")&&pitbossProof.includes("SERVER HMAC TEST VECTOR · NOT A GAME ROUND")&&pitbossProof.includes("The server nonce advanced"),"PitBoss must show a server proof and clearly separate it from game settlement");
assert.ok(pitbossProof.includes("actual === expected")&&pitbossProof.includes("VERIFIED: revealed seed matches the prior commitment"),"PitBoss seed rotation must verify the revealed seed against the previous commitment");
assert.ok(pitbossApp.includes("separate server seed panel above can verify seed commitments")&&pitbossApp.includes("not generated or settled by that server proof"),"PitBoss must distinguish local demo session stats from server seed proof and settlement");
console.log("PitBoss proof checks passed: authenticated HMAC test vector, nonce visibility, seed reveal verification and explicit non-settlement disclosure.");

assert.ok(index.includes("css/stake-inspired-lobby-lock.css?v=20261222-layoutlock1"),"approved Stake-inspired lounge layout lock must load after all legacy styles");
const block1Css=read("css/lounge-block1-responsive-type.css");
assert.ok(/css\/lounge-block1-responsive-type\.css\?v=[^"]+/.test(index),"Block 1 responsive repair must load with a cache-busting version after every existing stylesheet");
assert.ok(block1Css.includes("flex-direction:row!important")&&block1Css.includes("width:100vw!important")&&block1Css.includes("height:74px!important"),"mobile and tablet emblem navigation must stay in one fixed horizontal row");
assert.ok(block1Css.includes("grid-template-columns:repeat(2,minmax(0,1fr))!important")&&block1Css.includes("nth-child(3)"),"featured and full game grids must use two columns on compact screens with a centered third feature");
assert.ok(block1Css.includes("font-size:11px!important")&&block1Css.includes("color:#c5b9b2!important"),"game descriptions must use readable contrast and type sizing");
const layoutLock=read("css/stake-inspired-lobby-lock.css");
assert.ok(layoutLock.includes("#jj-featured-games{")&&layoutLock.includes("repeat(3,minmax(0,1fr))"),"featured floor must remain a deliberate three-card desktop row");
assert.ok(layoutLock.includes("#jj-casino-lobby{")&&layoutLock.includes("repeat(3,minmax(0,1fr))"),"full six-game collection must remain a three-column desktop grid");
assert.ok(layoutLock.includes("@media(max-width:900px)")&&layoutLock.includes("repeat(2,minmax(0,1fr))"),"featured and full game collections must use two columns on mobile/tablet");
