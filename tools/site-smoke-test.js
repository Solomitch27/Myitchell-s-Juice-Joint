"use strict";
const fs=require("node:fs");
const assert=require("node:assert/strict");
const read=p=>fs.readFileSync(p,"utf8");
const app=read("js/app.js"),games=read("js/games.js"),demo=read("js/demo-slot.js"),wallet=read("js/wallet.js");
const engine=read("js/bio-hazard-engine.js"),multi=read("js/multi-slot-demo.js"),couch=read("js/couch-lock-engine.js");
const experience=read("js/lounge-experience.js");
const blackjack=read("js/blackjack.js");
const controlPanel=read("js/control-panel.js");
const chat=read("js/lounge-chat.js");
const pitboss=read("js/pitboss.js");
const walletSource=read("js/wallet.js");
const floorSimulation=read("js/lounge-floor-simulation.js");
const css=read("css/style.css"),artCss=read("css/game-art-fallbacks.css"),index=read("index.html");
const bioCover=read("assets/games/bio-hazard.svg"),couchCover=read("assets/games/couch-lock.svg"),soloCover=read("assets/games/solos-stash.svg"),christmasCover=read("assets/games/christmas-heist.svg");
assert.ok(app.includes("CREATE ACCOUNT")&&app.includes("SIGN IN")&&app.includes("jj-profile-form"),"shared Gamer Tag account form must support registration and sign-in");
assert.ok(controlPanel.includes("SERVER NOT CONFIGURED")&&controlPanel.includes("streamAccess()")&&controlPanel.includes("jj_pitboss_server_role_v1")&&!controlPanel.includes("42027")&&!controlPanel.includes("27420")&&!controlPanel.includes("jj-mod-pin-save")&&controlPanel.includes("SERVER-VERIFIED TICKETS")&&!controlPanel.includes("jj-raffle-entries"),"PitBoss must require server roles and server-verified raffle tickets; no browser PINs or manual ticket lists");
assert.ok(controlPanel.includes("SERVER REQUIRED · Stream-code claims are disabled")&&controlPanel.includes("input.disabled=!connected")&&controlPanel.includes("window.__jjServerRainExpiry")&&!controlPanel.includes('return "LOCAL PREVIEW · "+money(d.amount)+" credits added to this browser."'),"stream codes and Rain must be server-backed and disabled when the service is offline");
assert.ok(chat.includes("LIVE CHAT OFFLINE")&&chat.includes("local preview messages stay in this browser")&&chat.includes("LOCAL PREVIEW")&&!index.includes("MJJ VIP")&&!index.includes("01:24:17")&&index.includes("jj-rain-sidebar-timer")&&index.includes("DEMO PLAY BALANCE"),"offline chat, community countdown and wallet must not impersonate live services");
assert.ok(index.includes("HOUSE SIMULATION")&&floorSimulation.includes("100 HOUSE CHARACTERS"),"simulated lounge characters must not be presented as live viewers");
assert.ok(pitboss.includes("SERVER SEED COMMITMENT CHECK")&&!pitboss.includes("PROVABLY-FAIR SEED CHECK")&&pitboss.includes("not connected to a playable game outcome or payout"),"seed commitment must not be misrepresented as a provably-fair game settlement");
assert.ok(walletSource.includes("nyx1000_v2")&&walletSource.includes("nyx_saved_bonuses_v1")&&walletSource.includes("jj_legacy_migration_v1")&&walletSource.includes("jj_legacy_import_backup_v1")&&walletSource.includes("jj_demo_legacy_wallet_snapshot_v1")&&!walletSource.includes('setItem("nyx1000_v2"')&&!walletSource.includes('setItem("nyx_saved_bonuses_v1"')&&app.includes("SAVED BONUS RECORDS"),"legacy wallet and Bonus Hunt must import once with a rollback snapshot while source keys remain untouched");
assert.ok(!app.includes('#jj-profile-save").onclick'),"profile save must have one submit handler");
const rasterChipFiles=["couch-lock","solos-stash","christmas-heist","bio-hazard","snowball-blitz","midnight-blackjack"];
for(const id of rasterChipFiles){
  const path="assets/lobby/chips/"+id+".webp";
  assert.ok(fs.existsSync(path),"missing dedicated raster lobby chip: "+id);
  assert.ok(games.includes(path),"game registry must use dedicated raster chip: "+id);
  if(id==="couch-lock")assert.ok(games.includes("assets/lobby/chips/couch-lock.webp?v=20261225-chip-art1"),"Couch Lock lobby must use its approved raster emblem");
}
assert.ok(css.includes(".jj-game-chip{position:absolute")&&!/^\.jj-game-chip\s*\{\s*display\s*:\s*none\s*!important\s*;?\s*\}/m.test(css)&&!artCss.includes("#jj-casino-lobby .jj-game-chip"),"casino lobby chips must remain visible; do not globally suppress the custom chip artwork");
assert.ok(["hazard","flask","dna","barrel","bio"].every(id=>bioCover.includes(`<use href="#${id}" width="100" height="100"/>`)),"Bio Hazard cabinet preview must render its own illustrated symbols inside the reel wells");
assert.ok(!couchCover.includes("../symbols/couch-lock.svg#")&&["cl-leaf","cl-bud","cl-bong","cl-papers","cl-jar"].every(id=>couchCover.includes(`id="${id}"`)),"Couch Lock cabinet preview must embed its symbol art locally so it renders inside an image");
assert.ok(["crown","vault","gem","key","seven"].every(id=>soloCover.includes(`<use href="#${id}" width="100" height="100"/>`)),"Solo's Stash cabinet preview must render its illustrated symbols");
assert.ok(["santa","gift","reindeer","diamond","dynamite"].every(id=>christmasCover.includes(`<use href="#${id}" width="100" height="100"/>`)),"Christmas Heist cabinet preview must render its illustrated symbols");
assert.ok(fs.existsSync("assets/symbols/bio-hazard-art-atlas.webp"),"original Bio Hazard 4×2 atlas must exist");
assert.ok(demo.includes("jj-bio-sprite"),"Bio Hazard tiles must render the original sprite atlas");
assert.ok(demo.includes('SPRITE={wild:0,flask:1,specimen:2,barrel:3,mask:4,injector:5,multiplier:6,scatter:7}'),"Bio Hazard sprite map must match the original 4×2 art");
assert.ok(demo.includes("index%4")&&demo.includes("Math.floor(index/4)"),"Bio Hazard atlas coordinates must use four columns and two rows");
assert.ok(css.includes("background-size:400% 200%"),"Bio Hazard sprites must use the original 4×2 atlas geometry");
assert.ok(css.includes("#jj-demo-reels .jj-demo-reel-strip{height:100%;gap:0}"),"Bio Hazard settled reel cells must remain square");
assert.ok(css.includes("bio-hazard-art-atlas.webp"),"Bio Hazard CSS must use the original art atlas");
assert.ok(css.includes("dedicated finished cabinet pass"),"Bio Hazard cabinet finishing styles must be present");
assert.ok(demo.includes('id="jj-save-hunt"')&&demo.includes('localStorage.setItem("jj_bonus_hunt"'),"Bio Hazard must save directly into the lounge Bonus Hunt queue");
assert.ok(app.includes("jj:bonusHuntUpdate")&&demo.includes("jj:bonusHuntUpdate"),"Bio Hazard and lobby must stay synchronized with the Bonus Hunt queue");
assert.ok(demo.includes("NATURAL RTP ~96.5%")&&demo.includes("BUY MODELS ~96.5%"),"Bio Hazard cabinet must show audited RTP values for both bonus buys");
assert.ok(wallet.includes('type === "BET" || type === "BONUS BUY"'),"Bonus Buy costs must count toward session wager and NET statistics");
assert.ok(wallet.includes("getTotalWagered")&&wallet.includes("jj_demo_total_wagered"),"VIP progression must use a persistent cumulative demo-wager total");
assert.ok(app.includes("refreshDashboardPanels")&&app.includes("jj:walletUpdate"),"lower lounge panels must refresh after wallet and bonus queue events");
assert.ok(index.includes("js/wallet.js?")&&index.includes("js/app.js?"),"wallet and app scripts must be cache-busted");
assert.ok(index.includes("js/lounge-experience.js?")&&index.includes("css/lounge-feature.bundle.css?")&&index.includes("Hosted by Solomitc27 • Virtual credits only • No cash value • 21+ Entertainment Only"),"shared lounge audio, age acknowledgment and host disclaimer must be included");
assert.ok(experience.includes("jj_21plus_ack_v1")&&experience.includes("This acknowledgment is not identity or age verification")&&experience.includes("jj_audio_muted_v1")&&experience.includes("window.JJ_AUDIO"),"adult acknowledgment must be honest and audio preference must persist independently");
assert.ok(experience.includes("jj:audioMuteChanged")&&multi.includes("data-jj-sound-toggle")&&demo.includes("data-jj-sound-toggle")&&blackjack.includes("data-jj-sound-toggle"),"header and every slot/table cabinet must share one synchronized mute control");
assert.ok(demo.includes("result.cascades>1")&&demo.includes("JJ_AUDIO?.cascade()"),"Bio Hazard tumble chains must use the shared cascade sound effect");
assert.ok(blackjack.includes("jj-bj-split")&&blackjack.includes("jj-bj-insurance")&&blackjack.includes("settleDealerBlackjack")&&blackjack.includes("insuranceBet*3")&&!blackjack.includes("No split or insurance option"),"Midnight Blackjack must implement split hands and 2:1 insurance rather than advertise missing rules");
assert.ok(wallet.includes("resetSession()")&&wallet.includes("startedAt"),"wallet must persist local session identity and reset controls");
assert.ok(app.includes("SESSION CHECK")&&app.includes("RETURN / WAGER")&&app.includes("not certified RTP")&&app.includes("not generated or settled by that server proof"),"PitBoss must display transparent local session metrics and clearly separate seed proofs from game settlement");
assert.ok(wallet.includes("recordReplay(replay)")&&wallet.includes("jj_demo_big_win_replays"),"wallet must retain capped local big-win replay snapshots");
assert.ok(multi.includes("total/wager>=50")&&multi.includes("replaySteps.push")&&multi.includes("function replay(replayId)"),"slot games must capture and replay 50×+ cascade snapshots");
assert.ok(app.includes("BIG WIN REPLAYS")&&app.includes("data-replay-id")&&app.includes("jj:replayUpdate")&&app.includes("JJ_MULTI_DEMOS?.replay"),"PitBoss must expose saved big-win replays and wire their playback action");
assert.ok(css.includes(".jj-replay-row"),"big-win replay archive must have responsive row styling");
assert.ok(app.includes("saved local VIP XP")&&!app.includes("tiers[tier].rate"),"VIP panel must use persisted VIP XP and must not display an undefined reward rate");
assert.ok(app.includes("function vipPage()")&&app.includes("function cagePage()")&&app.includes("data-cage-transfer=\"buy\"")&&app.includes("data-cage-transfer=\"cashout\""),"VIP Club and The Cage must expose progression and cashier chip exchange");
assert.ok(app.includes("THE CASHIER • CHIP EXCHANGE")&&app.includes("RECENT TRANSACTIONS")&&!app.slice(app.indexOf("function cagePage()"),app.indexOf("function dashboardPanels()")).includes("BLACKJACK"),"The Cage must be a cashier, not a game/table room");
assert.ok(app.includes("VISIT THE CASHIER")&&app.includes("CHIP EXCHANGE"),"lounge dashboard must route The Cage card to the cashier");
assert.ok(css.includes(".jj-vip-ladder")&&css.includes(".jj-cage-window-grid")&&css.includes(".jj-cage-counter"),"VIP and cashier pages must have responsive premium styling");
assert.ok(app.includes("data-vault-preset")&&app.includes("jj-vault-play-total")&&app.includes("VAULT ACTIVITY"),"Vault must expose quick transfer presets, balance split and transfer activity");
assert.ok(app.includes('wallet.getBalance():wallet.getVault()')&&app.includes("available*Number(percent)/100"),"Vault presets must calculate from the current available balance");
assert.ok(css.includes(".jj-vault-split")&&css.includes(".jj-vault-presets")&&css.includes(".jj-vault-history"),"Vault improvements must have responsive styling");
assert.ok(/js\/app\.js\?v=[^"]+/.test(index)&&/css\/lounge-core\.bundle\.css\?v=[^"]+/.test(index)&&/css\/lounge-feature\.bundle\.css\?v=[^"]+/.test(index),"cashier app and ordered lounge CSS bundles must bypass stale caches");
assert.ok(wallet.includes("getDailyReloadStatus()")&&wallet.includes("claimDailyReload()")&&wallet.includes("jj_cage_daily_reloads"),"Cage must track daily reload claims in local storage");
assert.ok(wallet.includes("24 * 60 * 60 * 1000")&&wallet.includes("amount: 4000")&&wallet.includes("this.balance === 0")&&wallet.includes("this.balance !== 0")&&wallet.includes("limit:2500"),"Cage must enforce one $4,000 reload per 24 hours and a $2,500 zero-balance Tab");
assert.ok(app.includes("data-daily-reload")&&app.includes("CLAIM +$4,000")&&app.includes('current==="cage"'),"Cage must expose and refresh the functional daily reload claim");
assert.ok(css.includes(".jj-cage-reload")&&css.includes(".jj-cage-reload-button"),"daily reload panel must have responsive styling");
assert.ok(index.includes("js/app.js?"),"Cage cashier assets must bypass stale caches");
assert.ok(css.includes(".jj-pitboss-session")&&css.includes(".jj-pitboss-metrics"),"PitBoss session panel must have responsive styling");
assert.ok(demo.includes("Engine.playFreeSpins"),"Bio Hazard 100× buy must use the bonus engine");
assert.ok(demo.includes("animateBoard(result.board"),"Bio Hazard paid spins must animate their final board");
assert.ok(engine.includes("board:lastBoard"),"bonus engine must return its final board");
assert.ok(!games.includes("cdn.bubble.io")&&!multi.includes("cdn.bubble.io"),"game runtime must not depend on external Bubble-hosted artwork");
assert.ok(multi.includes('cabinet:"assets/optimized/neon-couch-lock-lounge.webp"')&&multi.includes('art:"assets/optimized/christmas-heist-symbol-atlas.webp"')&&multi.includes("--sprite-image:url(../"),"all multi-slot games must render from local raster sprite artwork");
assert.ok(multi.includes("assets/optimized/solo-stash-symbol-atlas.webp"),"Solo Stash must use a rasterized copy of its original symbols");
assert.ok(!multi.includes("<svg"),"multi-slot symbol renderer must not emit inline SVG");
assert.ok(multi.includes("jj-multi-reel-strip"),"multi-game slots must use reel strips");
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
assert.ok(/css\/lounge-core\.bundle\.css\?v=[^"]+/.test(index)&&/css\/lounge-feature\.bundle\.css\?v=[^"]+/.test(index),"responsive lounge bundles must bypass stale caches");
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
assert.ok(multi.includes("jj-couch-cabinet-art")&&multi.includes("assets/optimized/neon-couch-lock-lounge.webp"),"Couch Lock must use its local raster cabinet art as the responsive game surround");
assert.ok(multi.includes("cabinetFrame.hidden=!active.cabinet")&&multi.includes("cabinetFrame.src=active.cabinet")&&css.includes('.jj-multi-window:not([data-game="couch-lock"]) .jj-couch-cabinet-art')&&read("css/lounge-core.bundle.css").includes('.jj-multi-window:not([data-game="couch-lock"]) .jj-couch-cabinet-art')&&index.includes("css/lounge-core.bundle.css?v=20261225-raster-game-art2"),"every configured multi-slot game must display its own local cabinet artwork using the currently served stylesheet");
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

assert.ok(app.includes("auth.signUp")&&app.includes("auth.signIn")&&read("js/supabase-auth.js").includes("signUp({ email, password, gamerTag })"),"Gamer Tag account registration and login must use Supabase email/password auth");
assert.ok(read("backend/worker.js").includes("/events/code/claim")&&read("backend/worker.js").includes("/events/rain/claim")&&read("backend/worker.js").includes("/events/bounty/award"),"server-side stream event claims and awards must exist");
console.log("Site smoke checks passed: shared profile, game chips, Bio Hazard atlas/bonus, Couch Lock math, animation, audio, controls, cabinet routing, and reel motion.");

assert.ok(index.includes("myitchell-s-juice-joint-logo.webp")&&index.includes("welcome-to-the-juice-joint.webp")&&app.includes('id="jj-lounge-banner"')&&app.includes('class="jj-hero-cta"')&&app.includes("EXPLORE THE FLOOR"),"optimized lounge logo, welcome artwork and casino hero CTA must remain wired");
const shellCss=read("css/lounge-reference-correction.css");
const coreBundle=read("css/lounge-core.bundle.css");
assert.ok(shellCss.includes("moody-luxurious-speakeasy-lounge.webp")&&shellCss.includes("welcome-to-the-juice-joint.webp")&&!shellCss.includes("midnight-juice-joint-casino-lounge"),"optimized speakeasy photo is the page environment; replica screenshot is reference-only");
assert.ok(shellCss.includes("#jj-footer")&&shellCss.includes("#jj-main{background:transparent"),"footer and main must preserve one continuous lounge environment");
assert.ok(index.includes('id="jj-global-search"')&&index.includes('data-drawer="sidebar"')&&index.includes('data-drawer="chat"'),"compact header search and mobile drawer toggles must exist");
assert.ok(coreBundle.includes("#jj-multi-sound{top:75%}")&&!coreBundle.includes("#jj-multi-sound{display:none}"),"Couch Lock must keep its cabinet sound toggle visible");
assert.ok(index.includes('id="jj-wallet-balance"')&&index.includes('id="jj-profile-button"')&&index.includes('data-section="cage"'),"live wallet and existing profile navigation must remain wired");
assert.ok(app.includes("function compactHomeFeatures()")&&app.includes("LOCAL DEMO WALLET")&&app.includes("VIP CLUB")&&app.includes("SPORTSBOOK"),"wallet, VIP and sportsbook shortcuts must render after featured games");
assert.ok(app.includes('name:"BRONZE",next:5000,rate:"0.25%"')&&app.includes('name:"SILVER",next:15000,rate:"0.50%"')&&app.includes('name:"GOLD",next:30000,rate:"1.00%"')&&app.includes('name:"PLATINUM",next:50000,rate:"2.00%"')&&app.includes('name:"OBSIDIAN",next:Infinity,rate:"3.00%"'),"VIP progression must use the five approved wager thresholds and rakeback tiers");
assert.ok(app.includes("function compactHomeFeatures()")&&app.includes("LOCAL DEMO WALLET")&&app.includes("VIP CLUB")&&app.includes("SPORTSBOOK"),"compact homepage feature cards must render after featured games");
assert.ok(app.includes("data-chat-tab")&&app.includes("jj-global-search")&&app.includes("function setDrawer"),"chat tabs, global search and mobile drawers must be wired");

assert.ok(read("js/navigation.js").includes("Live Casino")&&read("js/navigation.js").includes("Pitboss 27")&&read("js/navigation.js").includes("Promotions")&&!read("js/navigation.js").includes('target: "vault"'),"sidebar must keep one route per destination and route Vault access through The Cage");
assert.ok(css.includes("#jj-header .jj-wallet-display{display:flex;flex-direction:column"),"mobile header must retain the live balance pill");

assert.ok(app.includes('badge.textContent=name+" · LOCAL"')&&index.includes('placeholder="Write a message..."')&&index.includes('<textarea rows="2"')&&!index.includes('aria-label="Write a message" disabled'),"chat composer must accept clearly local-only preview messages");
assert.ok(app.includes('class="jj-profile-initial"')&&app.includes('class="jj-profile-crest"'),"profile control must retain its uploaded crest and account initial");

assert.ok(css.includes("#jj-sidebar{display:flex!important;flex-direction:column!important;position:fixed!important")&&css.includes("#jj-chat-panel{display:flex!important;flex-direction:column!important;position:fixed!important")&&css.includes("#jj-sidebar.jj-drawer-open{transform:translateX(0)!important}")&&css.includes("#jj-chat-panel.jj-drawer-open{transform:translateX(0)!important}"),"mobile drawers must slide in from the sides");

assert.ok(css.includes("@media (min-width: 768px)")&&css.includes("grid-template-columns:200px minmax(0,1fr) 260px")&&css.includes("#jj-sidebar{grid-column:1!important;grid-row:2!important;display:flex!important")&&css.includes("#jj-chat-panel{grid-column:3!important;grid-row:2!important;display:flex!important"),"tablet and desktop must use the visible three-column frame");

assert.ok(read("js/control-panel.js").includes("JJ_API.streamAccess()")&&read("js/control-panel.js").includes("serverRole!==which"),"connected PitBoss unlock must verify the matching server Host/Mod role");
assert.ok(read("js/lounge-api.js").includes('streamAccess: () => request("/stream/access")')&&(read("js/lounge-api.js").match(/streamAccess: \(\) => request\("\/stream\/access"\)/g)||[]).length===1,"stream role API wrapper must be unique");

assert.ok(app.includes("UPDATE PASSWORD")&&app.includes("auth.updatePassword")&&!app.includes("CHANGE PIN & SIGN OUT OTHER DEVICES")&&!app.includes("jj-profile-pin"),"signed-in profile must use Supabase password updates and must not retain the retired four-digit PIN UI");

const walletLedger=read("backend/migrations/006-wallet-settlement-ledger.sql");
const backendDocs=read("docs/connected-lounge-backend.md");
assert.ok(walletLedger.includes("CREATE TABLE IF NOT EXISTS wallet_operations")&&walletLedger.includes("idempotency_key TEXT PRIMARY KEY"),"wallet ledger must enforce unique idempotency keys");
assert.ok(walletLedger.includes("amount_cents INTEGER")&&walletLedger.includes("CHECK(amount_cents <> 0)"),"wallet mutations must use signed integer cents");
assert.ok(walletLedger.includes("CREATE TABLE IF NOT EXISTS game_round_settlements")&&walletLedger.includes("UNIQUE(fair_session_id,nonce)")&&walletLedger.includes("idempotency_key TEXT NOT NULL UNIQUE"),"round ledger must prevent duplicate nonce and request settlement");
assert.ok(walletLedger.includes("CHECK(wager_cents > 0)")&&walletLedger.includes("CHECK(payout_cents >= 0)")&&walletLedger.includes("json_valid(settlement_json)"),"settled round records must validate amounts and JSON payloads");
assert.ok(backendDocs.includes("This is a data-layer foundation, not an activated settlement service")&&backendDocs.includes("existing `POST /api/round` still returns a seed-derived HMAC digest"),"backend docs must clearly disclose that server settlement is not active");
console.log("Wallet ledger schema checks passed: idempotency, integer-cent accounting, unique fair-session nonces, and honest settlement status.");

const accountApp=read("js/app.js"),accountAuth=read("js/supabase-auth.js"),accountIndex=read("index.html");
assert.ok(accountApp.includes("auth.signUp")&&accountApp.includes("auth.signIn")&&accountApp.includes("auth.sendPasswordReset")&&accountApp.includes("auth.updatePassword")&&accountApp.includes("auth.signOut"),"profile must support Supabase signup, sign-in, password recovery/update and sign-out");
assert.ok(accountApp.includes("SUPABASE ACCOUNT WALLET")&&accountApp.includes("separate local demo credits")&&!accountApp.includes("jj-profile-pin")&&!accountApp.includes("accountRegister("),"profile must distinguish the Supabase wallet and retire the old PIN/D1 account UI");
assert.ok(accountAuth.includes('flowType: "pkce"')&&accountAuth.includes("sb_publishable_")&&accountAuth.includes("player_profiles")&&accountAuth.includes("player_wallets")&&accountAuth.includes('new URL("./", window.location.href)')&&accountAuth.includes("emailRedirectTo: appRedirectUrl()")&&accountAuth.includes("redirectTo: appRedirectUrl()"),"Supabase client must use PKCE, a publishable key, RLS-protected reads and preserve the GitHub Pages project callback path");
assert.ok(accountApp.includes('new URL("js/supabase-auth.js?v=20261223-lazy-auth1",document.baseURI)')&&accountApp.includes("import(moduleUrl)")&&!accountIndex.includes("js/supabase-auth.js"),"Profile must lazy-load the Supabase auth module only when opened");
console.log("Supabase account checks passed: email/password flows, PKCE, public Gamer Tag, and explicit local-demo wallet separation.");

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
assert.ok(read("css/lounge-feature.bundle.css").includes("/* SOURCE: css/destination-experiences.css */"),"destination experience styles must remain in the ordered feature bundle.");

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

assert.ok(read("css/lounge-feature.bundle.css").includes("/* SOURCE: css/stake-inspired-lobby-lock.css */"),"approved Stake-inspired lounge layout lock must remain in the ordered feature bundle");
const block1Css=read("css/lounge-block1-responsive-type.css");
assert.ok(read("css/lounge-feature.bundle.css").includes("/* SOURCE: css/lounge-block1-responsive-type.css */"),"Block 1 responsive repair must remain in the ordered feature bundle");
assert.ok(block1Css.includes("flex-direction:row!important")&&block1Css.includes("width:100vw!important")&&block1Css.includes("height:74px!important"),"mobile and tablet emblem navigation must stay in one fixed horizontal row");
assert.ok(block1Css.includes("grid-template-columns:repeat(2,minmax(0,1fr))!important")&&block1Css.includes("nth-child(3)"),"featured and full game grids must use two columns on compact screens with a centered third feature");
assert.ok(block1Css.includes("font-size:11px!important")&&block1Css.includes("color:#c5b9b2!important"),"game descriptions must use readable contrast and type sizing");
const layoutLock=read("css/stake-inspired-lobby-lock.css");
assert.ok(layoutLock.includes("#jj-featured-games{")&&layoutLock.includes("repeat(3,minmax(0,1fr))"),"featured floor must remain a deliberate three-card desktop row");
assert.ok(layoutLock.includes("#jj-casino-lobby{")&&layoutLock.includes("repeat(3,minmax(0,1fr))"),"full six-game collection must remain a three-column desktop grid");
assert.ok(layoutLock.includes("@media(max-width:900px)")&&layoutLock.includes("repeat(2,minmax(0,1fr))"),"featured and full game collections must use two columns on mobile/tablet");

assert.ok(multi.includes('cabinet:"assets/optimized/solo-stash-cabinet.webp"')&&multi.includes('cabinet:"assets/optimized/neon-christmas-heist-slot-machine-1-.webp"'),"Solo Stash and Christmas Heist must use local cabinet artwork");
assert.ok(fs.existsSync("assets/optimized/solo-stash-cabinet.webp")&&fs.existsSync("assets/optimized/neon-christmas-heist-slot-machine-1-.webp"),"Solo Stash and Christmas Heist cabinet art files must exist");
