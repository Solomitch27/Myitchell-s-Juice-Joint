"use strict";
const fs=require("node:fs");
const {chromium}=require("playwright");
const site=process.env.SITE_URL||"http://127.0.0.1:8000/";
fs.mkdirSync("artifacts",{recursive:true});
const report={site,checks:[],errors:[]};
async function inspect(browser,name,viewport){
 const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:name==="mobile",hasTouch:name==="mobile",reducedMotion:"reduce"});
 const page=await context.newPage(),pageErrors=[];
 page.on("pageerror",e=>pageErrors.push(e.message));
 const url=new URL(site);url.searchParams.set("christmas-heist-check",Date.now().toString());
 await page.goto(url.toString(),{waitUntil:"domcontentloaded",timeout:60000});
 await page.waitForSelector('#jj-featured-games [data-launch="christmas-heist"]',{timeout:30000});
 await page.locator('#jj-featured-games [data-launch="christmas-heist"]').first().click();
 await page.waitForFunction(()=>{const root=document.querySelector("#jj-multi-cabinet");return root&&!root.hidden;},{timeout:15000});
 const before=await page.evaluate(()=>{
  const root=document.querySelector("#jj-multi-cabinet"),modal=root.querySelector(".jj-multi-window"),board=root.querySelector("#jj-multi-reels");
  const cells=[...board.querySelectorAll(".jj-multi-cell")],cols=[...board.querySelectorAll(".jj-multi-reel-column")];
  const rect=modal.getBoundingClientRect();
  return{title:document.querySelector("#jj-multi-title")?.textContent,cellCount:cells.length,reelColumns:cols.length,cellsPerReel:cols.map(c=>c.querySelectorAll(".jj-multi-cell").length),modal:{width:Math.round(rect.width),height:Math.round(rect.height),scrollHeight:modal.scrollHeight,clientHeight:modal.clientHeight},viewport:{width:innerWidth,documentWidth:document.documentElement.scrollWidth},engineLoaded:!!window.CHRISTMAS_HEIST_ENGINE};
 });
 if(before.cellCount!==15||before.reelColumns!==5||before.cellsPerReel.some(n=>n!==3))report.errors.push(name+": Christmas Heist reel geometry is not 5 columns × 3 rows");
 if(!before.engineLoaded)report.errors.push(name+": Christmas Heist math engine did not load before cabinet launch");
 if(before.viewport.documentWidth>before.viewport.width+2)report.errors.push(name+": horizontal page overflow");
 await page.screenshot({path:"artifacts/christmas-heist-"+name+"-initial.png"});
 await page.evaluate(()=>{
  const sequence=[.13,.13,.13,.13,.26,.39,.51,.64,.76,.89,.01,.26,.39,.51,.64];
  let index=0;Math.random=()=>index<sequence.length?sequence[index++]:.99;
 });
 await page.locator("#jj-multi-spin").click();
 await page.waitForFunction(()=>{const panel=document.querySelector("#jj-bonus-stage");return panel&&!panel.hidden&&panel.querySelectorAll(".jj-bonus-cell").length===15;},{timeout:15000});
 const triggered=await page.locator("#jj-bonus-stage").innerText();
 if(!triggered.includes("HOLD & WIN")||!triggered.includes("3 RESPINS LEFT"))report.errors.push(name+": four-Gift trigger did not initialize three Hold & Win respins");
 await page.screenshot({path:"artifacts/christmas-heist-"+name+"-hold-win.png"});
 await page.waitForFunction(()=>Number(document.querySelector("#jj-multi-spins")?.textContent||"0")===1&&document.querySelector("#jj-bonus-stage")?.hidden,{timeout:15000});
 const after=await page.evaluate(()=>({spins:document.querySelector("#jj-multi-spins")?.textContent,balance:document.querySelector("#jj-multi-balance")?.textContent,bonusHidden:document.querySelector("#jj-bonus-stage")?.hidden,message:document.querySelector("#jj-multi-message")?.textContent}));
 if(after.spins!=="1"||!after.bonusHidden)report.errors.push(name+": Hold & Win did not settle back into the base game");
 if(pageErrors.length)report.errors.push(name+": browser exceptions: "+pageErrors.join(" | "));
 report.checks.push({device:name,before,triggered,after,browserExceptions:pageErrors});
 await context.close();
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{await inspect(browser,"mobile",{width:390,height:844});await inspect(browser,"desktop",{width:1440,height:900});}
 finally{await browser.close();}
 fs.writeFileSync("artifacts/christmas-heist-visual-report.json",JSON.stringify(report,null,2));
 console.log(JSON.stringify({checks:report.checks.map(c=>({device:c.device,cells:c.before.cellCount,columns:c.before.reelColumns,holdWin:c.triggered.includes("HOLD & WIN"),settled:c.after.bonusHidden})),errors:report.errors},null,2));
 if(report.errors.length)process.exit(1);
})().catch(error=>{report.errors.push(error.stack||error.message);fs.writeFileSync("artifacts/christmas-heist-visual-report.json",JSON.stringify(report,null,2));console.error(error);process.exit(1);});
