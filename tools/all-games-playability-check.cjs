"use strict";
const fs=require("node:fs");
const {chromium}=require("playwright");
const site=process.env.SITE_URL||"https://solomitch27.github.io/Myitchell-s-Juice-Joint/";
fs.mkdirSync("artifacts",{recursive:true});
const report={site,checks:[],errors:[]};
const liveGames=["couch-lock","solos-stash","christmas-heist","bio-hazard-1000","midnight-blackjack"];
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
 const errors=[],pageErrors=[];page.on("pageerror",e=>{pageErrors.push(e.message);errors.push("pageerror: "+e.message);});page.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))errors.push("console: "+m.text());});page.on("response",r=>{if(r.status()>=400)errors.push("http "+r.status()+": "+r.url());});page.on("requestfailed",r=>errors.push("request failed: "+r.url()+" "+(r.failure()?.errorText||"")));
 await page.goto(site,{waitUntil:"domcontentloaded",timeout:60000});
 const ageAccept=page.locator("[data-jj-age-accept]");
 if(await ageAccept.count())await ageAccept.click();
 await page.waitForFunction(()=>window.JJ_WALLET&&window.JJ_GAMES&&window.JJ_MULTI_DEMOS&&window.JJ_DEMO_SLOT&&window.JJ_BLACKJACK&&window.JJ_AUDIO,undefined,{timeout:30000});
 const headerSound=page.locator(".jj-header-actions [data-jj-sound-toggle]");
 if(await headerSound.count()!==1)report.errors.push("Global header sound toggle is missing.");
 else {
  await headerSound.click();
  if(await page.evaluate(()=>localStorage.getItem("jj_audio_muted_v1"))!=="true")report.errors.push("Header sound toggle did not persist mute state.");
  await headerSound.click();
  if(await page.evaluate(()=>localStorage.getItem("jj_audio_muted_v1"))!=="false")report.errors.push("Header sound toggle did not restore sound.");
 }
 await page.evaluate(()=>{localStorage.setItem("jj_demo_balance","10000");location.reload();});
 await page.waitForFunction(()=>window.JJ_WALLET?.getBalance()===10000,undefined,{timeout:15000});
 for(const id of liveGames){
  const startErrors=errors.length,startPageErrors=pageErrors.length;
  await page.locator('#jj-casino-lobby button[data-launch="'+id+'"]').click();
  const cabinetSelector=id==="midnight-blackjack"?"#jj-blackjack":id==="bio-hazard-1000"?"#jj-demo-cabinet":"#jj-multi-cabinet";
  await page.waitForFunction(selector=>{const root=document.querySelector(selector);return root&&!root.hidden&&root.querySelector("[data-jj-sound-toggle]");},cabinetSelector,{timeout:10000});
  const cabinetSound=page.locator(cabinetSelector+" [data-jj-sound-toggle]:visible").first();
  await cabinetSound.click();
  if(await page.evaluate(()=>localStorage.getItem("jj_audio_muted_v1"))!=="true"||!(await headerSound.textContent()).includes("SOUND OFF"))report.errors.push(id+": cabinet toggle did not mute and synchronize the global header.");
  await cabinetSound.click();
  if(await page.evaluate(()=>localStorage.getItem("jj_audio_muted_v1"))!=="false"||!(await headerSound.textContent()).includes("SOUND ON"))report.errors.push(id+": cabinet toggle did not restore and synchronize global sound.");
  if(id==="midnight-blackjack"){
   await page.waitForFunction(()=>{const r=document.querySelector("#jj-blackjack");return r&&!r.hidden;},undefined,{timeout:10000});
   const beforeWagered=await page.evaluate(()=>window.JJ_WALLET.getTotalWagered());
   await page.locator("#jj-bj-deal").click();
   await page.waitForFunction(()=>document.querySelectorAll("#jj-bj-player-cards .jj-bj-card").length===2,undefined,{timeout:10000});
   const state=await page.evaluate(()=>({cards:document.querySelectorAll("#jj-bj-player-cards .jj-bj-card").length,dealDisabled:document.querySelector("#jj-bj-deal").disabled,hitDisabled:document.querySelector("#jj-bj-hit").disabled,splitControl:!!document.querySelector("#jj-bj-split"),insuranceControl:!!document.querySelector("#jj-bj-insurance"),balance:window.JJ_WALLET.getBalance(),totalWagered:window.JJ_WALLET.getTotalWagered()}));
   if(state.cards!==2||state.totalWagered<=beforeWagered||!state.splitControl||!state.insuranceControl)report.errors.push(id+": deal, wager or Split/Insurance controls are missing");
   const actions={hit:false,stand:false,doubleDown:false,split:false,insuranceOffered:false};
   if(await page.locator("#jj-bj-insurance").isVisible()){actions.insuranceOffered=true;await page.locator("#jj-bj-decline").click();}
   if(!await page.locator("#jj-bj-split").isDisabled()){await page.locator("#jj-bj-split").click();actions.split=true;}
   if(!await page.locator("#jj-bj-hit").isDisabled()){await page.locator("#jj-bj-hit").click();actions.hit=true;}
   for(let hand=0;hand<4&&!await page.locator("#jj-bj-stand").isDisabled();hand++){await page.locator("#jj-bj-stand").click();actions.stand=true;}
   await page.waitForFunction(()=>document.querySelector("#jj-bj-hit").disabled&&document.querySelector("#jj-bj-stand").disabled,undefined,{timeout:5000});
   if(!await page.locator("#jj-bj-deal").isDisabled()){
    await page.locator("#jj-bj-deal").click();
    await page.waitForFunction(()=>document.querySelectorAll("#jj-bj-player-cards .jj-bj-card").length>=2,undefined,{timeout:10000});
    if(await page.locator("#jj-bj-insurance").isVisible()){actions.insuranceOffered=true;await page.locator("#jj-bj-decline").click();}
    if(!await page.locator("#jj-bj-split").isDisabled()){await page.locator("#jj-bj-split").click();actions.split=true;}
    else if(!await page.locator("#jj-bj-double").isDisabled()){await page.locator("#jj-bj-double").click();actions.doubleDown=true;}
    for(let hand=0;hand<4&&!await page.locator("#jj-bj-stand").isDisabled();hand++){await page.locator("#jj-bj-stand").click();actions.stand=true;}
    await page.waitForFunction(()=>document.querySelector("#jj-bj-hit").disabled&&document.querySelector("#jj-bj-stand").disabled,undefined,{timeout:5000});
   }
   const rigAvailable=await page.evaluate(()=>typeof window.JJ_BLACKJACK.__testRig==="function");
   if(!rigAvailable)report.errors.push("Blackjack local regression rig is missing.");
   else {
    await page.evaluate(()=>window.JJ_BLACKJACK.__testRig({hands:[{cards:[{f:"8",s:"♠",v:8},{f:"8",s:"♥",v:8}],bet:10,done:false,split:false,splitAces:false,naturalEligible:true}],dealer:[{f:"6",s:"♣",v:6},{f:"10",s:"♠",v:10}],phase:"player",activeHand:0,insuranceBet:0,bet:10}));
    if(await page.locator("#jj-bj-split").isDisabled())report.errors.push("Blackjack matching pair did not enable Split.");
    else {await page.locator("#jj-bj-split").click();for(let hand=0;hand<4&&!await page.locator("#jj-bj-stand").isDisabled();hand++)await page.locator("#jj-bj-stand").click();await page.waitForFunction(()=>document.querySelector("#jj-bj-deal").disabled===false,undefined,{timeout:5000});if(await page.locator("#jj-bj-player-cards .jj-bj-player-hand").count()!==2)report.errors.push("Blackjack Split did not create two separate hands.");}
    const beforeInsurance=await page.evaluate(()=>window.JJ_WALLET.getBalance());
    await page.evaluate(()=>window.JJ_BLACKJACK.__testRig({hands:[{cards:[{f:"10",s:"♠",v:10},{f:"8",s:"♥",v:8}],bet:10,done:false,split:false,splitAces:false,naturalEligible:true}],dealer:[{f:"A",s:"♠",v:11},{f:"K",s:"♥",v:10}],phase:"insurance",activeHand:0,insuranceBet:0,bet:10}));
    if(!await page.locator("#jj-bj-insurance").isVisible())report.errors.push("Blackjack dealer Ace did not offer Insurance.");
    else await page.locator("#jj-bj-insurance").click();
    await page.waitForFunction(()=>document.querySelector("#jj-bj-insurance").hidden,undefined,{timeout:5000});
    const insuranceResult=await page.locator("#jj-bj-message").textContent(),afterInsurance=await page.evaluate(()=>window.JJ_WALLET.getBalance());
    if(!insuranceResult.includes("INSURANCE PAID 2:1")||Math.round((afterInsurance-beforeInsurance)*100)!==1000)report.errors.push("Blackjack Insurance did not settle at 2:1.");
    const beforeNatural=await page.evaluate(()=>window.JJ_WALLET.getBalance());
    await page.evaluate(()=>window.JJ_BLACKJACK.__testRig({hands:[{cards:[{f:"A",s:"♠",v:11},{f:"K",s:"♥",v:10}],bet:10,done:false,split:false,splitAces:false,naturalEligible:true}],dealer:[{f:"6",s:"♣",v:6},{f:"10",s:"♠",v:10}],phase:"player",activeHand:0,insuranceBet:0,bet:10}));
    await page.locator("#jj-bj-stand").click();
    await page.waitForFunction(()=>document.querySelector("#jj-bj-deal").disabled===false,undefined,{timeout:5000});
    const naturalResult=await page.locator("#jj-bj-message").textContent(),afterNatural=await page.evaluate(()=>window.JJ_WALLET.getBalance());
    if(!naturalResult.includes("BLACKJACK 3:2")||Math.round((afterNatural-beforeNatural)*100)!==2500)report.errors.push("Natural Blackjack did not pay 3:2.");
    await page.evaluate(()=>window.JJ_BLACKJACK.__testRig({hands:[{cards:[{f:"A",s:"♠",v:11},{f:"A",s:"♥",v:11}],bet:10,done:false,split:false,splitAces:false,naturalEligible:true}],dealer:[{f:"6",s:"♣",v:6},{f:"10",s:"♠",v:10}],phase:"player",activeHand:0,insuranceBet:0,bet:10}));
    await page.locator("#jj-bj-split").click();
    const splitAces=await page.locator("#jj-bj-player-cards .jj-bj-player-hand").count(),splitAceCards=await page.locator("#jj-bj-player-cards .jj-bj-player-hand .jj-bj-card").count();
    if(splitAces!==2||splitAceCards!==4)report.errors.push("Split aces did not receive one card each and stand.");
   }
   await page.locator("#jj-blackjack [data-bj-close]").last().click();
   await page.waitForFunction(()=>document.querySelector("#jj-blackjack").hidden,undefined,{timeout:5000});
   report.checks.push({game:id,result:"deal, player action and round settlement completed",state,actions});
  }else if(id==="bio-hazard-1000"){
   await page.waitForFunction(()=>{const r=document.querySelector("#jj-demo-cabinet");return r&&!r.hidden;},undefined,{timeout:10000});
   await page.waitForFunction(()=>document.querySelectorAll("#jj-demo-reels .jj-reel-cell").length===30,undefined,{timeout:10000});
   const bioAtlas=await page.locator("#jj-demo-reels .jj-bio-sprite").first().evaluate(el=>getComputedStyle(el).backgroundImage);
   if(!bioAtlas.includes("bio-hazard-art-atlas.webp"))report.errors.push(id+": Bio Hazard must render its local WebP sprite atlas");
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
   const expectedCabinet={"couch-lock":"neon-couch-lock-lounge.webp","solos-stash":"solo-stash-cabinet.webp","christmas-heist":"neon-christmas-heist-slot-machine-1-.webp"}[id];
   await page.waitForFunction(n=>document.querySelectorAll("#jj-multi-reels .jj-multi-cell").length===n,expected,{timeout:10000});
   await page.waitForFunction(()=>{const img=document.querySelector("#jj-multi-cabinet .jj-couch-cabinet-art");return img&&!img.hidden&&img.complete&&img.naturalWidth>0;},undefined,{timeout:10000});
   const cabinetArt=await page.locator("#jj-multi-cabinet .jj-couch-cabinet-art").first().evaluate(img=>({src:img.currentSrc,loaded:img.complete&&img.naturalWidth>0,hidden:img.hidden}));
   if(!cabinetArt.loaded||cabinetArt.hidden||!cabinetArt.src.includes(expectedCabinet))report.errors.push(id+": expected local cabinet artwork "+expectedCabinet+" did not render (got "+cabinetArt.src+")");
   if(id==="couch-lock"||id==="solos-stash"||id==="christmas-heist"){
    const spriteImages=await page.locator("#jj-multi-reels .jj-multi-symbol-art").evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).backgroundImage));
    if(!spriteImages.length||spriteImages.some(src=>!src.includes(".webp")))report.errors.push(id+": raster sprite atlas did not render for the live cabinet");
   }
   const beforeWagered=await page.evaluate(()=>window.JJ_WALLET.getTotalWagered());
   if(id==="christmas-heist")await page.evaluate(()=>{window.__jjQARandom=Math.random;Math.random=()=>0.13;});
   await page.locator("#jj-multi-spin").click();
   let holdTriggered=false;
   if(id==="christmas-heist"){
    await page.waitForFunction(()=>{const p=document.querySelector("#jj-bonus-stage");return p&&!p.hidden&&p.textContent.includes("HOLD & WIN");},undefined,{timeout:10000});
    holdTriggered=true;
   }
   const closeSelector=id==="couch-lock"?".jj-couch-lobby":"[data-multi-close]";
   const closeBlocked=await page.locator("#jj-multi-cabinet "+closeSelector).isDisabled();
   if(!closeBlocked)report.errors.push(id+": cabinet close was not locked during an active spin");
   await page.waitForFunction(()=>Number(document.querySelector("#jj-multi-spins")?.textContent||0)>=1&&!document.querySelector("#jj-multi-spin")?.disabled,undefined,{timeout:35000});
   if(id==="christmas-heist")await page.evaluate(()=>{Math.random=window.__jjQARandom;delete window.__jjQARandom;});
   const first=await page.evaluate(()=>({cells:document.querySelectorAll("#jj-multi-reels .jj-multi-cell").length,spins:Number(document.querySelector("#jj-multi-spins").textContent),wagered:document.querySelector("#jj-multi-wagered").textContent,balance:window.JJ_WALLET.getBalance(),transactions:window.JJ_WALLET.getTransactions().length,totalWagered:window.JJ_WALLET.getTotalWagered()}));
   if(id==="christmas-heist"&&!holdTriggered)report.errors.push(id+": deterministic Gift trigger did not open Hold & Win");
   if(first.spins!==1||first.cells!==expected||first.totalWagered<=beforeWagered)report.errors.push(id+": first spin did not settle, wager ledger did not increase, or board geometry is wrong");
   if(id==="solos-stash"){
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
    if(pageErrors.length>startPageErrors)report.errors.push(id+": MAX BET flow caused a JavaScript page error: "+pageErrors.slice(startPageErrors).join(" | "));
   }else{
    await page.locator("#jj-multi-paytable").click();
   }
   let paytable=await page.locator("#jj-multi-pay-panel").isVisible();
   if(!paytable){await page.locator("#jj-multi-paytable").click();paytable=await page.locator("#jj-multi-pay-panel").isVisible();}
   if(!paytable)report.errors.push(id+": paytable did not open");
   const closeState=await page.evaluate(()=>{const root=document.querySelector("#jj-multi-cabinet"),button=root?.querySelector("[data-multi-close]"),style=button?getComputedStyle(button):null,rect=button?.getBoundingClientRect();return {rootHidden:!!root?.hidden,buttonExists:!!button,buttonDisplay:style?.display,buttonVisibility:style?.visibility,buttonRect:rect?{x:rect.x,y:rect.y,width:rect.width,height:rect.height}:null,windowHidden:root?getComputedStyle(root.querySelector(".jj-multi-window")).display:null};});
   await page.screenshot({path:"artifacts/close-state-"+id+".png",fullPage:false});
   if(id==="couch-lock"){
    const lobby=page.locator("#jj-multi-cabinet .jj-couch-lobby");
    if(!await lobby.isVisible())report.errors.push(id+": custom LOBBY control is not visible");
    else await lobby.click();
   }else{
    const closeVisible=!closeState.rootHidden&&closeState.buttonExists&&closeState.buttonDisplay!=="none"&&closeState.buttonVisibility!=="hidden"&&(closeState.buttonRect?.width||0)>0&&(closeState.buttonRect?.height||0)>0&&closeState.windowHidden!=="none";
    if(closeVisible){
     try{await page.locator("#jj-multi-cabinet [data-multi-close]").click({timeout:5000});}
     catch(error){report.errors.push(id+": visible close control click failed: "+error.message+" "+JSON.stringify(closeState));await page.evaluate(()=>window.JJ_MULTI_DEMOS?.close());}
    }else if(!closeState.rootHidden){
     report.errors.push(id+": close control is not visible: "+JSON.stringify(closeState));
     await page.evaluate(()=>window.JJ_MULTI_DEMOS?.close());
    }
   }
   await page.waitForFunction(()=>document.querySelector("#jj-multi-cabinet").hidden,undefined,{timeout:5000});
   report.checks.push({game:id,result:"spin settled and cabinet returned to lobby",state:first,paytable,closeState,holdTriggered});

  }
  if(errors.length>startErrors)report.errors.push(id+": browser errors: "+errors.slice(startErrors).join(" | "));
  await page.screenshot({path:"artifacts/game-audit-after-"+id+".png",fullPage:false});
 }
 const snowball=await page.locator('#jj-casino-lobby [data-game="snowball-blitz"]').getAttribute("data-game");
 const snowStatus=await page.locator('#jj-casino-lobby [data-game="snowball-blitz"] .jj-game-status').textContent();
 if(!/COMING SOON/i.test(snowStatus||""))report.errors.push("Snowball Blitz status is not clearly marked Coming Soon");
 report.snowball={cardFound:!!snowball,status:snowStatus};
 report.browserErrors=errors;
 await browser.close();
 fs.writeFileSync("artifacts/all-games-playability-report.json",JSON.stringify(report,null,2));
 if(report.errors.length){console.error(report.errors.join("\n"));process.exitCode=1;}else console.log(JSON.stringify(report,null,2));
})().catch(e=>{report.errors.push(e.stack||e.message);fs.writeFileSync("artifacts/all-games-playability-report.json",JSON.stringify(report,null,2));console.error(e);process.exit(1);});
