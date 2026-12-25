"use strict";
const fs=require("node:fs");
const {chromium}=require("playwright");
const site=process.env.SITE_URL||"https://solomitch27.github.io/Myitchell-s-Juice-Joint/";
fs.mkdirSync("artifacts",{recursive:true});
const report={site,checks:[],errors:[]};
const liveGames=["couch-lock","solos-stash","christmas-heist","snowball-blitz","bio-hazard-1000","midnight-blackjack"];
async function waitForBuild(){
 const html=fs.readFileSync("index.html","utf8");
 const versions=["js/games.js","js/wallet.js","js/multi-slot-demo.js","js/demo-slot.js","js/blackjack.js"].map(p=>html.match(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\?v=([^\"]+)"))?.[1]);
 if(versions.some(v=>!v))throw new Error("Missing game runtime cache version");
 for(let i=0;i<36;i++){try{const r=await fetch(site,{cache:"no-store"}),s=await r.text();if(r.ok&&versions.every(v=>s.includes(v)))return;}catch{}await new Promise(r=>setTimeout(r,5000));}
 throw new Error("Deployed game runtime did not become available");
}
(async()=>{
 await waitForBuild();
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error")errors.push("console: "+m.text());});
 await page.goto(site,{waitUntil:"domcontentloaded",timeout:60000});
 await page.waitForFunction(()=>window.JJ_WALLET&&window.JJ_GAMES&&window.JJ_MULTI_DEMOS&&window.JJ_DEMO_SLOT&&window.JJ_BLACKJACK,undefined,{timeout:30000});
 await page.evaluate(()=>{localStorage.setItem("jj_demo_balance","10000");location.reload();});
 await page.waitForFunction(()=>window.JJ_WALLET?.getBalance()===10000,undefined,{timeout:15000});
 const heroImages=page.locator(".jj-game-art > img");
 for(let i=0;i<await heroImages.count();i++){
  const image=heroImages.nth(i);
  await image.scrollIntoViewIfNeeded();
  try{await image.evaluate(img=>img.decode());}catch{}
 }
 const lobbyArt=await page.evaluate(()=>[...document.querySelectorAll(".jj-game-art > img")].map(img=>({game:img.closest(".jj-game-card")?.dataset.game,src:img.getAttribute("src"),loaded:img.complete&&img.naturalWidth>0,width:img.naturalWidth,height:img.naturalHeight})));
 report.lobbyArt=lobbyArt;
 if(lobbyArt.length<6||lobbyArt.some(image=>!image.loaded))report.errors.push("One or more lobby hero images failed to decode: "+JSON.stringify(lobbyArt.filter(image=>!image.loaded)));
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:"artifacts/lobby-desktop-1440x1000.png",fullPage:true});
 await page.setViewportSize({width:390,height:844});
 const mobileLobby=await page.evaluate(()=>{
  const nav=document.querySelector("#jj-mobile-nav"),style=nav?getComputedStyle(nav):null,rect=nav?.getBoundingClientRect();
  const labels=[...document.querySelectorAll("#jj-mobile-nav button small")].map(node=>node.textContent.trim());
  return {viewport:window.innerWidth,documentWidth:document.documentElement.scrollWidth,navDisplay:style?.display,navRect:rect?{x:rect.x,y:rect.y,width:rect.width,height:rect.height,bottom:rect.bottom}:null,labels};
 });
 report.mobileLobby=mobileLobby;
 if(mobileLobby.navDisplay==="none"||!mobileLobby.navRect||mobileLobby.navRect.width===0||mobileLobby.navRect.height===0)report.errors.push("390px lobby: mobile dock is not visible");
 if(mobileLobby.labels.length!==6||!mobileLobby.labels.includes("PROFILE"))report.errors.push("390px lobby: expected six bottom destinations including Profile, got "+JSON.stringify(mobileLobby.labels));
 if(mobileLobby.documentWidth>mobileLobby.viewport+2)report.errors.push("390px lobby: horizontal overflow "+mobileLobby.documentWidth+"px > "+mobileLobby.viewport+"px");
 await page.screenshot({path:"artifacts/lobby-mobile-390x844.png",fullPage:true});
 await page.setViewportSize({width:1440,height:1000});
 for(const id of liveGames){
  const startErrors=errors.length;
  await page.locator('#jj-casino-lobby button[data-launch="'+id+'"]').click();
  if(id==="midnight-blackjack"){
   await page.waitForFunction(()=>{const r=document.querySelector("#jj-blackjack");return r&&!r.hidden;},undefined,{timeout:10000});
   const beforeWagered=await page.evaluate(()=>window.JJ_WALLET.getTotalWagered());
   await page.locator("#jj-bj-deal").click();
   await page.waitForFunction(()=>document.querySelectorAll("#jj-bj-player-cards .jj-bj-card").length===2,undefined,{timeout:10000});
   const state=await page.evaluate(()=>({cards:document.querySelectorAll("#jj-bj-player-cards .jj-bj-card").length,dealDisabled:document.querySelector("#jj-bj-deal").disabled,hitDisabled:document.querySelector("#jj-bj-hit").disabled,balance:window.JJ_WALLET.getBalance(),totalWagered:window.JJ_WALLET.getTotalWagered()}));
   if(state.cards!==2||state.totalWagered<=beforeWagered)report.errors.push(id+": deal did not create two player cards and debit wager");
   const actions={hit:false,stand:false,doubleDown:false};
   if(!await page.locator("#jj-bj-hit").isDisabled()){await page.locator("#jj-bj-hit").click();actions.hit=true;}
   if(!await page.locator("#jj-bj-stand").isDisabled()){await page.locator("#jj-bj-stand").click();actions.stand=true;}
   await page.waitForFunction(()=>document.querySelector("#jj-bj-hit").disabled&&document.querySelector("#jj-bj-stand").disabled,undefined,{timeout:5000});
   if(!await page.locator("#jj-bj-deal").isDisabled()){
    // Deterministic second hand guarantees a two-card hand and reproducible double-down.
    await page.evaluate(()=>{window.__jjBJQARandom=Math.random;Math.random=()=>0.999999;});
    await page.locator("#jj-bj-deal").click();
    await page.waitForFunction(()=>document.querySelectorAll("#jj-bj-player-cards .jj-bj-card").length===2,undefined,{timeout:10000});
    if(!await page.locator("#jj-bj-double").isDisabled()){await page.locator("#jj-bj-double").click();actions.doubleDown=true;}
    else report.errors.push(id+": deterministic regression hand did not enable double-down");
    await page.waitForFunction(()=>document.querySelector("#jj-bj-hit").disabled&&document.querySelector("#jj-bj-stand").disabled,undefined,{timeout:5000});
    const settledBet=await page.locator("#jj-bj-bet").textContent();
    if(settledBet.trim()!=="$10.00")report.errors.push(id+": double-down changed the selected bet after settlement: "+settledBet);
    const wageredAfterDouble=await page.evaluate(()=>window.JJ_WALLET.getTotalWagered());
    await page.locator("#jj-bj-deal").click();
    await page.waitForFunction(()=>document.querySelectorAll("#jj-bj-player-cards .jj-bj-card").length===2,undefined,{timeout:10000});
    const nextHandWager=await page.evaluate(before=>window.JJ_WALLET.getTotalWagered()-before,wageredAfterDouble);
    if(Math.abs(nextHandWager-10)>0.001)report.errors.push(id+": next hand did not use the original $10 base wager; wager delta was "+nextHandWager);
    if(!await page.locator("#jj-bj-stand").isDisabled())await page.locator("#jj-bj-stand").click();
    await page.waitForFunction(()=>document.querySelector("#jj-bj-hit").disabled&&document.querySelector("#jj-bj-stand").disabled,undefined,{timeout:5000});
    await page.evaluate(()=>{if(window.__jjBJQARandom){Math.random=window.__jjBJQARandom;delete window.__jjBJQARandom;}});
   }
   await page.locator("#jj-blackjack [data-bj-close]").last().click();
   await page.waitForFunction(()=>document.querySelector("#jj-blackjack").hidden,undefined,{timeout:5000});
   report.checks.push({game:id,result:"deal, player action, deterministic double-down, settlement and next-hand base-bet reset completed",state,actions});
  }else if(id==="bio-hazard-1000"){
   await page.waitForFunction(()=>{const r=document.querySelector("#jj-demo-cabinet");return r&&!r.hidden;},undefined,{timeout:10000});
   await page.waitForFunction(()=>document.querySelectorAll("#jj-demo-reels .jj-reel-cell").length===30,undefined,{timeout:10000});
   const hazardHeader=await page.locator("#jj-demo-cabinet .jj-hazard-top").textContent();
   const hazardCalibration=await page.evaluate(()=>({maxWin:window.BioHazardEngine?.CONFIG.maxWin,breachMultiplier:window.BioHazardEngine?.CONFIG.bonusBreachScaleMultiplier,baseBuyScale:window.BioHazardEngine?.CONFIG.bonusBuyScale}));
   if(!String(hazardHeader).includes("10,000× MAX"))report.errors.push(id+": cabinet max-win label does not match the 10,000× engine cap: "+hazardHeader);
   if(hazardCalibration.maxWin!==10000||hazardCalibration.breachMultiplier!==2.84)report.errors.push(id+": engine max-win/250× calibration constants are inconsistent: "+JSON.stringify(hazardCalibration));
   const beforeWagered=await page.evaluate(()=>window.JJ_WALLET.getTotalWagered());
   await page.locator("#jj-demo-spin").click();
   await page.waitForFunction(()=>Number(document.querySelector("#jj-demo-spins")?.textContent||0)>=1&&!document.querySelector("#jj-demo-spin")?.disabled,undefined,{timeout:15000});
   const state=await page.evaluate(()=>({cells:document.querySelectorAll("#jj-demo-reels .jj-reel-cell").length,spins:Number(document.querySelector("#jj-demo-spins").textContent),balance:window.JJ_WALLET.getBalance(),transactions:window.JJ_WALLET.getTransactions().length,totalWagered:window.JJ_WALLET.getTotalWagered()}));
   if(state.spins!==1||state.cells!==30||state.totalWagered<=beforeWagered)report.errors.push(id+": spin did not settle, board geometry is wrong, or wager ledger did not increase");
   await page.locator("#jj-demo-buy").click();
   await page.waitForFunction(()=>Number(document.querySelector("#jj-demo-spins")?.textContent||0)>=2&&!document.querySelector("#jj-demo-buy")?.disabled,undefined,{timeout:20000});
   const standardBuy=await page.evaluate(()=>({spins:Number(document.querySelector("#jj-demo-spins").textContent),balance:window.JJ_WALLET.getBalance()}));
   await page.locator("#jj-demo-breach").click();
   await page.waitForFunction(()=>Number(document.querySelector("#jj-demo-spins")?.textContent||0)>=3&&!document.querySelector("#jj-demo-breach")?.disabled,undefined,{timeout:20000});
   const breachBuy=await page.evaluate(()=>({spins:Number(document.querySelector("#jj-demo-spins").textContent),balance:window.JJ_WALLET.getBalance()}));
   const buyState={standardBuy,breachBuy};
   const close=page.locator("#jj-demo-cabinet .jj-cabinet-close");
   if(await close.isVisible())await close.click();else await page.evaluate(()=>window.JJ_DEMO_SLOT?.close());
   await page.waitForFunction(()=>document.querySelector("#jj-demo-cabinet").hidden,undefined,{timeout:5000});
   report.checks.push({game:id,result:"6×5 spin plus 100× Bonus Buy and 250× Bio-Breach settled; cabinet closed",state,buyState});
  }else{
   await page.waitForFunction(()=>{const r=document.querySelector("#jj-multi-cabinet");return r&&!r.hidden;},undefined,{timeout:10000});
   const expected=id==="couch-lock"?49:id==="solos-stash"?20:15;
   await page.waitForFunction(n=>document.querySelectorAll("#jj-multi-reels .jj-multi-cell").length===n,expected,{timeout:10000});
   const beforeWagered=await page.evaluate(()=>window.JJ_WALLET.getTotalWagered());
   if(id==="christmas-heist")await page.evaluate(()=>{window.__jjQARandom=Math.random;Math.random=()=>0.13;});
   if(id==="snowball-blitz")await page.evaluate(()=>{window.__jjQARandom=Math.random;Math.random=()=>0.01;});
   await page.locator("#jj-multi-spin").click();
   const closeSelector=id==="couch-lock"?".jj-couch-lobby":"[data-multi-close]";
   const closeBlocked=await page.locator("#jj-multi-cabinet "+closeSelector).isDisabled();
   if(!closeBlocked)report.errors.push(id+": cabinet close was not locked during an active spin");
   let holdTriggered=false;
   if(id==="christmas-heist"){
    await page.waitForFunction(()=>{const p=document.querySelector("#jj-bonus-stage");return p&&!p.hidden&&p.textContent.includes("HOLD & WIN");},undefined,{timeout:10000});
    holdTriggered=true;
   }
   let freeSpinsCompleted=false;
   if(id==="snowball-blitz"){
    await page.waitForFunction(()=>{const p=document.querySelector("#jj-bonus-stage");return p&&!p.hidden&&p.textContent.includes("FREE SPINS COMPLETE");},undefined,{timeout:30000});
    freeSpinsCompleted=true;
   }
   await page.waitForFunction(()=>Number(document.querySelector("#jj-multi-spins")?.textContent||0)>=1&&!document.querySelector("#jj-multi-spin")?.disabled,undefined,{timeout:35000});
   if(id==="christmas-heist"||id==="snowball-blitz")await page.evaluate(()=>{Math.random=window.__jjQARandom;delete window.__jjQARandom;});
   const first=await page.evaluate(()=>({cells:document.querySelectorAll("#jj-multi-reels .jj-multi-cell").length,spins:Number(document.querySelector("#jj-multi-spins").textContent),wagered:document.querySelector("#jj-multi-wagered").textContent,balance:window.JJ_WALLET.getBalance(),transactions:window.JJ_WALLET.getTransactions().length,totalWagered:window.JJ_WALLET.getTotalWagered()}));
   if(id==="christmas-heist"&&!holdTriggered)report.errors.push(id+": deterministic Gift trigger did not open Hold & Win");
   if(id==="snowball-blitz"&&!freeSpinsCompleted)report.errors.push(id+": three or more Scatters did not complete 10 Free Spins");
   if(first.spins!==1||first.cells!==expected||first.totalWagered<=beforeWagered)report.errors.push(id+": first spin did not settle, wager ledger did not increase, or board geometry is wrong");
   if(id==="solos-stash"){
    const symbolAssets=await page.locator("#jj-multi-reels .jj-multi-symbol-image").evaluateAll(images=>images.map(image=>({src:image.getAttribute("src"),loaded:image.complete&&image.naturalWidth>0})));
    if(!symbolAssets.length||symbolAssets.some(asset=>!asset.loaded))report.errors.push(id+": one or more extracted raster symbols failed to load: "+JSON.stringify(symbolAssets.filter(asset=>!asset.loaded)));
    await page.locator("#jj-multi-paytable").click();
    const wildRule=await page.locator("#jj-multi-pay-panel").textContent();
    if(!wildRule.includes("expands to fill its entire reel"))report.errors.push(id+": expanding wild rule is missing from paytable");
    await page.locator("#jj-multi-paytable").click();
    let wildObserved=String(await page.locator("#jj-multi-message").textContent()).includes("EXPANDING WILD");
    for(let n=0;n<12&&!wildObserved;n++){
     const before=Number(await page.locator("#jj-multi-spins").textContent());
     await page.locator("#jj-multi-spin").click();
     await page.waitForFunction(v=>Number(document.querySelector("#jj-multi-spins")?.textContent||0)>v&&!document.querySelector("#jj-multi-spin")?.disabled,before,{timeout:12000});
     wildObserved=String(await page.locator("#jj-multi-message").textContent()).includes("EXPANDING WILD");
    }
    if(!wildObserved)report.errors.push(id+": expanding wild did not activate in 13 sample spins");
    await page.locator("#jj-multi-max").click();
    if(errors.length>startErrors)report.errors.push(id+": MAX BET control threw a browser error");
   }else{
    await page.locator("#jj-multi-paytable").click();
   }
   let paytable=await page.locator("#jj-multi-pay-panel").isVisible();
   if(!paytable){await page.locator("#jj-multi-paytable").click();paytable=await page.locator("#jj-multi-pay-panel").isVisible();}
   if(!paytable)report.errors.push(id+": paytable did not open");
   const closeState=await page.evaluate(()=>{const root=document.querySelector("#jj-multi-cabinet"),button=root?.querySelector("[data-multi-close]"),style=button?getComputedStyle(button):null,rect=button?.getBoundingClientRect();return {rootHidden:!!root?.hidden,buttonExists:!!button,buttonDisplay:style?.display,buttonVisibility:style?.visibility,buttonRect:rect?{x:rect.x,y:rect.y,width:rect.width,height:rect.height}:null,inViewport:!!rect&&rect.bottom>0&&rect.top<window.innerHeight&&rect.right>0&&rect.left<window.innerWidth,windowHidden:root?getComputedStyle(root.querySelector(".jj-multi-window")).display:null};});
   await page.screenshot({path:"artifacts/close-state-"+id+".png",fullPage:false});
   if(id==="couch-lock"){
    const lobby=page.locator("#jj-multi-cabinet .jj-couch-lobby");
    if(!await lobby.isVisible())report.errors.push(id+": custom LOBBY control is not visible");
    else await lobby.click();
   }else{
    const closeVisible=!closeState.rootHidden&&closeState.buttonExists&&closeState.buttonDisplay!=="none"&&closeState.buttonVisibility!=="hidden"&&closeState.inViewport&&(closeState.buttonRect?.width||0)>0&&(closeState.buttonRect?.height||0)>0&&closeState.windowHidden!=="none";
    if(closeVisible){
     try{await page.locator("#jj-multi-cabinet [data-multi-close]").click({timeout:5000});}
     catch(error){report.errors.push(id+": visible close control click failed: "+error.message+" "+JSON.stringify(closeState));await page.evaluate(()=>window.JJ_MULTI_DEMOS?.close());}
    }else if(!closeState.rootHidden){
     report.errors.push(id+": close control is not visible: "+JSON.stringify(closeState));
     await page.evaluate(()=>window.JJ_MULTI_DEMOS?.close());
    }
   }
   await page.waitForFunction(()=>document.querySelector("#jj-multi-cabinet").hidden,undefined,{timeout:5000});
   report.checks.push({game:id,result:id==="snowball-blitz"?"5×3 spin and 10 Free Spins completed":"spin settled and cabinet returned to lobby",state:first,paytable,closeState,holdTriggered,freeSpinsCompleted});

  }
  if(errors.length>startErrors)report.errors.push(id+": browser errors: "+errors.slice(startErrors).join(" | "));
  await page.screenshot({path:"artifacts/game-audit-after-"+id+".png",fullPage:false});
 }
 const snowball=await page.locator('#jj-casino-lobby [data-game="snowball-blitz"]').getAttribute("data-game");
 const snowStatus=await page.locator('#jj-casino-lobby [data-game="snowball-blitz"] .jj-game-status').textContent();
 if(!/DEMO PLAYABLE/i.test(snowStatus||""))report.errors.push("Snowball Blitz status is not clearly marked Demo Playable");
 report.snowball={cardFound:!!snowball,status:snowStatus};
 report.browserErrors=errors;
 await browser.close();
 fs.writeFileSync("artifacts/all-games-playability-report.json",JSON.stringify(report,null,2));
 if(report.errors.length){console.error(report.errors.join("\n"));process.exitCode=1;}else console.log(JSON.stringify(report,null,2));
})().catch(e=>{report.errors.push(e.stack||e.message);fs.writeFileSync("artifacts/all-games-playability-report.json",JSON.stringify(report,null,2));console.error(e);process.exit(1);});
