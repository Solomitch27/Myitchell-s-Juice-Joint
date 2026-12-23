"use strict";
const fs=require("node:fs");
const {chromium}=require("playwright");
const site=process.env.SITE_URL||"https://solomitch27.github.io/Myitchell-s-Juice-Joint/";
fs.mkdirSync("artifacts",{recursive:true});
const report={site,checks:[],errors:[]};
const index=fs.readFileSync("index.html","utf8");
const cssVersion=index.match(/css\/style\.css\?v=([^"]+)/)?.[1];
const engineVersion=index.match(/js\/bio-hazard-engine\.js\?v=([^"]+)/)?.[1];
const slotVersion=index.match(/js\/demo-slot\.js\?v=([^"]+)/)?.[1];
if(!cssVersion||!engineVersion||!slotVersion)throw new Error("Bio Hazard asset cache versions are missing");

async function waitForDeployedBuild(){
  for(let attempt=0;attempt<30;attempt++){
    try{
      const response=await fetch(site,{cache:"no-store"});
      const html=await response.text();
      if(response.ok&&html.includes(cssVersion)&&html.includes(engineVersion)&&html.includes(slotVersion))return;
    }catch{}
    await new Promise(resolve=>setTimeout(resolve,10000));
  }
  throw new Error("GitHub Pages did not publish the current Bio Hazard assets within five minutes");
}

async function inspectDevice(browser,name,options){
  const context=await browser.newContext(options);
  const page=await context.newPage();
  const pageErrors=[];
  page.on("pageerror",error=>pageErrors.push(error.message));
  const url=new URL(site);url.searchParams.set("bio-visual-check",Date.now().toString());
  await page.goto(url.toString(),{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForSelector('#jj-casino-lobby [data-launch="bio-hazard-1000"]',{timeout:30000});
  await page.waitForFunction(()=>typeof window.JJ_DEMO_SLOT?.open==="function",undefined,{timeout:15000});
  await page.locator('#jj-casino-lobby button[data-launch="bio-hazard-1000"]').first().click();
  await page.waitForFunction(()=>{const root=document.querySelector("#jj-demo-cabinet");return root&&!root.hidden;},undefined,{timeout:15000});
  await page.waitForFunction(()=>document.querySelectorAll("#jj-demo-reels .jj-reel-cell").length===30,undefined,{timeout:15000});
  const before=await page.evaluate(async()=>{
    const atlas=new Image();atlas.src=new URL("assets/symbols/bio-hazard-art-atlas.webp",location.href).href;await atlas.decode();const atlasCanvas=document.createElement("canvas");atlasCanvas.width=atlas.naturalWidth;atlasCanvas.height=atlas.naturalHeight;atlasCanvas.getContext("2d").drawImage(atlas,0,0);const atlasPreview=atlasCanvas.toDataURL("image/png");
    const cells=[...document.querySelectorAll("#jj-demo-reels .jj-reel-cell")];
    const cellData=cells.map(el=>{
      const r=el.getBoundingClientRect(),art=el.querySelector(".jj-bio-sprite"),a=art?.getBoundingClientRect(),style=art?getComputedStyle(art):null;
      return {width:r.width,height:r.height,artWidth:a?.width||0,artHeight:a?.height||0,hasArt:!!art,hasLetter:!!el.querySelector(".jj-bio-letter"),backgroundImage:style?.backgroundImage||"",backgroundSize:style?.backgroundSize||"",backgroundPosition:style?.backgroundPosition||""};
    });
    const root=document.querySelector("#jj-demo-cabinet"),modal=root.querySelector(".jj-cabinet-window"),portrait=modal.querySelector(".jj-toxin-portrait"),portraitStyle=getComputedStyle(portrait);
    const portraitUrl=portraitStyle.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1]||"";
    const portraitImage=new Image();portraitImage.src=portraitUrl;let portraitLoaded=false;
    try{await portraitImage.decode();portraitLoaded=portraitImage.naturalWidth>0;}catch{}
    const meter=modal.querySelector("#jj-bonus-multiplier");
    const frame=modal.querySelector(".jj-hazard-frame"),board=modal.querySelector("#jj-demo-reels"),boardRect=board.getBoundingClientRect(),rect=modal.getBoundingClientRect();
    return {atlas:{width:atlas.naturalWidth,height:atlas.naturalHeight,preview:atlasPreview},cellCount:cells.length,cells:cellData,
      cabinet:{visible:!root.hidden,width:rect.width,height:rect.height,top:rect.top,bottom:rect.bottom,scrollHeight:modal.scrollHeight,clientHeight:modal.clientHeight},
      portrait:{url:portraitUrl,loaded:portraitLoaded},meter:meter?.textContent||"",board:{width:boardRect.width,height:boardRect.height,top:boardRect.top,bottom:boardRect.bottom,display:getComputedStyle(board).display,visibility:getComputedStyle(board).visibility},frame:!!frame,
      viewport:{width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth}};
  });
  const expectedSprite="bio-hazard-art-atlas.webp";
  const atlasPreview=before.atlas.preview;fs.writeFileSync("artifacts/bio-hazard-atlas.png",Buffer.from(atlasPreview.split(",")[1],"base64"));delete before.atlas.preview;
  const bad=before.cells.filter(c=>{const square=Math.abs(c.width-c.height)<=1;if(!square||(!c.hasArt&&!c.hasLetter))return true;if(c.hasArt)return !c.backgroundImage.includes(expectedSprite)||Math.abs(c.artWidth-c.artHeight)>1||!c.backgroundSize.includes("400%")||!c.backgroundSize.includes("200%");return false;});
  if(before.atlas.width!==768||before.atlas.height!==384)report.errors.push(name+": Bio Hazard symbol atlas dimensions are "+before.atlas.width+"×"+before.atlas.height+", expected 768×384 (4×2)");
  if(before.cellCount!==30||bad.length||!before.cells.some(c=>c.hasArt)||!before.cells.some(c=>c.hasLetter))report.errors.push(name+": "+bad.length+" of "+before.cellCount+" cells failed square geometry or original art/low-pay rendering");
  if(!before.cabinet.visible||!before.frame)report.errors.push(name+": Bio Hazard cabinet or hazard frame is missing");
  if(before.board.display==="none"||before.board.visibility==="hidden"||before.board.height<200||before.board.bottom>before.cabinet.bottom-8)report.errors.push(name+": complete five-row reel board is hidden or clipped in the cabinet viewport");
  if(!before.portrait.loaded)report.errors.push(name+": original Dr. Toxin portrait did not load");
  if(before.meter!=="1×")report.errors.push(name+": sticky multiplier bank did not initialize at 1×");
  if(before.viewport.documentWidth>before.viewport.width+2)report.errors.push(name+": page has horizontal overflow");
  if(name==="mobile"&&before.cabinet.height>before.viewport.height+2)report.errors.push(name+": mobile cabinet exceeds viewport height");
  await page.screenshot({path:"artifacts/bio-hazard-"+name+"-open.png",fullPage:true});
  const huntButton=page.locator("#jj-save-hunt");
  await huntButton.click();
  await page.waitForFunction(()=>document.querySelector("#jj-save-hunt")?.textContent.includes("SAVED TO HUNT")&&JSON.parse(localStorage.getItem("jj_bonus_hunt")||"[]").includes("bio-hazard-1000"),undefined,{timeout:5000});
  const queuedCard=await page.locator('#jj-casino-lobby [data-queue="bio-hazard-1000"]').first().getAttribute("aria-pressed");
  if(queuedCard!=="true")report.errors.push(name+": SAVE TO HUNT did not update the lobby card");
  await page.evaluate(()=>document.querySelector('[data-section="bonus-hunt"]')?.click());
  await page.waitForFunction(()=>document.querySelector("#jj-main .jj-hunt-summary-list")?.textContent.toUpperCase().includes("BIO HAZARD 1000"),undefined,{timeout:5000});
  await page.evaluate(()=>document.querySelector('[data-section="casino"]')?.click());
  await page.waitForFunction(()=>document.querySelector('#jj-casino-lobby [data-queue="bio-hazard-1000"]')?.getAttribute("aria-pressed")==="true",undefined,{timeout:5000});
  await huntButton.click();
  await page.waitForFunction(()=>document.querySelector("#jj-save-hunt")?.textContent.includes("SAVE TO HUNT")&&!JSON.parse(localStorage.getItem("jj_bonus_hunt")||"[]").includes("bio-hazard-1000"),undefined,{timeout:5000});
  const removedCard=await page.locator('#jj-casino-lobby [data-queue="bio-hazard-1000"]').first().getAttribute("aria-pressed");
  if(removedCard!=="false")report.errors.push(name+": removing Bio Hazard from Bonus Hunt did not update the lobby card");
  await page.locator("#jj-demo-spin").click();
  await page.waitForFunction(()=>document.querySelector("#jj-demo-spins")?.textContent==="1"&&!document.querySelector("#jj-demo-spin")?.disabled,undefined,{timeout:15000});
  await page.screenshot({path:"artifacts/bio-hazard-"+name+"-spin.png",fullPage:true});
  await page.locator("#jj-demo-buy").click();
  await page.waitForFunction(()=>document.querySelector("#jj-demo-message")?.textContent.includes("BONUS BUY 100× COMPLETE"),undefined,{timeout:20000});
  const bonus=await page.evaluate(()=>({message:document.querySelector("#jj-demo-message")?.textContent||"",multiplier:document.querySelector("#jj-bonus-multiplier")?.textContent||"",spins:document.querySelector("#jj-demo-spins")?.textContent||"",activity:window.JJ_WALLET.getSessionStats()}));
  if(!bonus.message.includes("STICKY MULTIPLIER"))report.errors.push(name+": Bonus Buy result does not report its sticky multiplier");
  if(!/^\d+×$/.test(bonus.multiplier))report.errors.push(name+": sticky multiplier bank did not update after Bonus Buy");
  if(bonus.activity.count!==2||bonus.activity.bets<101||Math.abs(bonus.activity.net-(bonus.activity.wins-bonus.activity.bets))>.01)report.errors.push(name+": Bonus Buy did not feed the shared wager/NET session metrics");
  if(pageErrors.length)report.errors.push(name+": browser errors: "+pageErrors.join(" | "));
  await page.screenshot({path:"artifacts/bio-hazard-"+name+"-bonus.png",fullPage:true});
  report.checks.push({device:name,before,bonus,hunt:{queuedCard,removedCard},pageErrors});
  await context.close();
}

(async()=>{
  await waitForDeployedBuild();
  const browser=await chromium.launch({headless:true});
  try{
    await inspectDevice(browser,"desktop",{viewport:{width:1440,height:1000},deviceScaleFactor:1});
    await inspectDevice(browser,"mobile",{viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  }finally{await browser.close();}
  fs.writeFileSync("artifacts/bio-hazard-visual-report.json",JSON.stringify(report,null,2));
  if(report.errors.length){console.error(report.errors.join("\n"));process.exitCode=1;}
  else console.log(JSON.stringify(report,null,2));
})();
