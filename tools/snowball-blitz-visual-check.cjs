"use strict";
const fs=require("node:fs"),{chromium}=require("playwright");
const site=process.env.SITE_URL||"http://127.0.0.1:8000/";
fs.mkdirSync("artifacts",{recursive:true});
const report={site,checks:[],errors:[]};
async function inspect(browser,name,viewport){
 const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:name==="mobile",hasTouch:name==="mobile",reducedMotion:"reduce"});
 const page=await context.newPage(),pageErrors=[];page.on("pageerror",e=>pageErrors.push(e.message));
 const url=new URL(site);url.searchParams.set("snowball-blitz-check",Date.now().toString());
 await page.goto(url.toString(),{waitUntil:"domcontentloaded",timeout:60000});
 await page.waitForSelector('#jj-casino-lobby [data-launch="snowball-blitz"]',{timeout:30000});
 await page.locator('#jj-casino-lobby [data-launch="snowball-blitz"]').first().click();
 await page.waitForFunction(()=>{const root=document.querySelector("#jj-multi-cabinet");return root&&!root.hidden;},{timeout:15000});
 await page.waitForFunction(()=>{const image=document.querySelector("#jj-multi-cabinet .jj-couch-cabinet-art");return image&&!image.hidden&&image.complete&&image.naturalWidth>0;},{timeout:15000});
 const before=await page.evaluate(()=>{
  const root=document.querySelector("#jj-multi-cabinet"),modal=root.querySelector(".jj-multi-window"),board=root.querySelector("#jj-multi-reels");
  const cells=[...board.querySelectorAll(".jj-multi-cell")],cols=[...board.querySelectorAll(".jj-multi-reel-column")],rect=modal.getBoundingClientRect();
  return{title:document.querySelector("#jj-multi-title")?.textContent,cellCount:cells.length,reelColumns:cols.length,cellsPerReel:cols.map(c=>c.querySelectorAll(".jj-multi-cell").length),modal:{width:Math.round(rect.width),height:Math.round(rect.height),scrollHeight:modal.scrollHeight,clientHeight:modal.clientHeight},viewport:{width:innerWidth,documentWidth:document.documentElement.scrollWidth},engineLoaded:!!window.SNOWBALL_BLITZ_ENGINE,artLoaded:document.querySelector('use[href*="snowball-blitz.svg"]')!==null,cabinetArtLoaded:(()=>{const image=document.querySelector("#jj-multi-cabinet .jj-couch-cabinet-art");return !!image&&!image.hidden&&image.complete&&image.naturalWidth>0;})()};
 });
 if(before.cellCount!==15||before.reelColumns!==5||before.cellsPerReel.some(n=>n!==3))report.errors.push(name+": reel geometry is not 5 columns × 3 rows");
 if(!before.engineLoaded)report.errors.push(name+": Snowball Blitz engine did not load");
 if(!before.artLoaded)report.errors.push(name+": custom Snowflake symbol art did not render into the board");
 if(!before.cabinetArtLoaded)report.errors.push(name+": supplied enchanted-ice cabinet artwork did not load");
 if(before.viewport.documentWidth>before.viewport.width+2)report.errors.push(name+": horizontal page overflow");
 const scrollCheck=await page.evaluate(()=>{const modal=document.querySelector(".jj-multi-window"),last=[...modal.querySelectorAll("button")].at(-1),bounds=modal.getBoundingClientRect();modal.scrollTop=modal.scrollHeight;const rect=last.getBoundingClientRect();return{overflowY:getComputedStyle(modal).overflowY,scrollTop:modal.scrollTop,scrollHeight:modal.scrollHeight,clientHeight:modal.clientHeight,lastButtonReachable:rect.top>=bounds.top-2&&rect.bottom<=bounds.bottom+2};});
 if(!["auto","scroll"].includes(scrollCheck.overflowY)||scrollCheck.scrollTop<1||!scrollCheck.lastButtonReachable)report.errors.push(name+": cabinet does not scroll all the way to the final control");
 await page.evaluate(()=>{document.querySelector(".jj-multi-window").scrollTop=0;});
 await page.screenshot({path:"artifacts/snowball-blitz-"+name+"-initial.png"});
 await page.evaluate(()=>{let n=0;Math.random=()=>n++<30?.01:.1;});
 await page.locator("#jj-multi-spin").click();
 await page.waitForFunction(()=>{const badge=document.querySelector("#jj-multi-free-spins");return badge&&!badge.hidden&&badge.textContent.includes("FREE SPINS: 10");},{timeout:15000});
 const feature=await page.evaluate(()=>({badge:document.querySelector("#jj-multi-free-spins")?.textContent,message:document.querySelector("#jj-multi-message")?.textContent,spinDisabled:document.querySelector("#jj-multi-spin")?.disabled,closeDisabled:document.querySelector("[data-multi-close]")?.disabled}));
 if(!feature.message?.includes("FREE SPINS")||!feature.spinDisabled||!feature.closeDisabled)report.errors.push(name+": free-spin feature did not lock paid-spin and exit controls");
 await page.waitForFunction(()=>{const badge=document.querySelector("#jj-multi-free-spins");return badge&&!badge.hidden&&badge.textContent.includes("14");},{timeout:15000});
 const retrigger=await page.evaluate(()=>({badge:document.querySelector("#jj-multi-free-spins")?.textContent,message:document.querySelector("#jj-multi-message")?.textContent}));
 if(!retrigger.badge?.includes("14"))report.errors.push(name+": a Snowflake scatter landing during Free Spins did not retrigger five spins");
 await page.evaluate(()=>{document.querySelector(".jj-multi-window").scrollTop=0;});
 await page.screenshot({path:"artifacts/snowball-blitz-"+name+"-free-spins.png"});
 await page.waitForFunction(()=>{const badge=document.querySelector("#jj-multi-free-spins");return badge&&badge.hidden&&document.querySelector("#jj-multi-spins")?.textContent==="16";},{timeout:30000});
 const after=await page.evaluate(()=>({spins:document.querySelector("#jj-multi-spins")?.textContent,badgeHidden:document.querySelector("#jj-multi-free-spins")?.hidden,message:document.querySelector("#jj-multi-message")?.textContent,balance:document.querySelector("#jj-multi-balance")?.textContent}));
 if(after.spins!=="16"||!after.badgeHidden)report.errors.push(name+": ten awarded plus five retriggered free spins did not settle cleanly");
 if(pageErrors.length)report.errors.push(name+": browser exceptions: "+pageErrors.join(" | "));
 report.checks.push({device:name,before,scrollCheck,feature,retrigger,after,browserExceptions:pageErrors});await context.close();
}
(async()=>{const browser=await chromium.launch({headless:true});try{await inspect(browser,"mobile",{width:390,height:844});await inspect(browser,"desktop",{width:1440,height:900});}finally{await browser.close();}
 fs.writeFileSync("artifacts/snowball-blitz-visual-report.json",JSON.stringify(report,null,2));
 console.log(JSON.stringify({checks:report.checks.map(c=>({device:c.device,cells:c.before.cellCount,columns:c.before.reelColumns,feature:c.feature.badge,settled:c.after.badgeHidden})),errors:report.errors},null,2));
 if(report.errors.length)process.exit(1);
})().catch(error=>{report.errors.push(error.stack||error.message);fs.writeFileSync("artifacts/snowball-blitz-visual-report.json",JSON.stringify(report,null,2));console.error(error);process.exit(1);});