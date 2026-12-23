"use strict";
const fs=require("node:fs");
const {chromium}=require("playwright");
const site=process.env.SITE_URL||"http://127.0.0.1:4173/";
fs.mkdirSync("artifacts",{recursive:true});
const report={site,viewport:"390x844",checks:[],errors:[]};
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const browserErrors=[];
 page.on("pageerror",e=>browserErrors.push(e.message));
 page.on("console",m=>{if(m.type()==="error")browserErrors.push("console: "+m.text());});
 page.on("requestfailed",r=>browserErrors.push("request failed: "+r.url()+" · "+(r.failure()?.errorText||"unknown")));
 await page.goto(site,{waitUntil:"domcontentloaded",timeout:60000});
 await page.waitForFunction(()=>window.JJ_GAMES&&document.querySelector("#jj-mobile-nav .jj-mobile-tab"),undefined,{timeout:30000});
 await page.waitForFunction(()=>document.querySelectorAll("#jj-mobile-nav .jj-mobile-tab").length===6,undefined,{timeout:10000});
 // The lobby registry is synchronous, but card art may be lazy-loaded.
 // Force eager fetch in this isolated audit context instead of scrolling cards
 // behind fixed/mobile elements; then verify decode and natural dimensions.
 const lobbyImages=page.locator("#jj-featured-games .jj-game-art img,#jj-casino-lobby .jj-game-art img");
 await lobbyImages.evaluateAll(async images=>{
  images.forEach(img=>{img.loading="eager";});
  await Promise.all(images.map(img=>new Promise(resolve=>{
   if(img.complete){resolve();return;}
   const finish=()=>resolve();
   img.addEventListener("load",finish,{once:true});
   img.addEventListener("error",finish,{once:true});
  })));
  await Promise.all(images.map(img=>img.decode().catch(()=>undefined)));
 });
 await page.evaluate(()=>window.scrollTo(0,0));
 const shell=await page.evaluate(()=>{
  const rect=el=>{const r=el?.getBoundingClientRect();return r?{x:r.x,y:r.y,width:r.width,height:r.height,top:r.top,right:r.right,bottom:r.bottom,left:r.left}:null};
  const nav=document.querySelector("#jj-mobile-nav"),featured=document.querySelector("#jj-featured-games"),grid=document.querySelector("#jj-casino-lobby");
  const chat=document.querySelector("#jj-chat-panel"),sidebar=document.querySelector("#jj-sidebar");
  return {
   viewport:{width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth},
   dock:{display:nav?getComputedStyle(nav).display:"missing",position:nav?getComputedStyle(nav).position:"",rect:rect(nav),labels:[...nav.querySelectorAll(".jj-mobile-tab small")].map(x=>x.textContent.trim())},
   featured:{display:featured?getComputedStyle(featured).display:"missing",columns:featured?getComputedStyle(featured).gridTemplateColumns:"",rect:rect(featured)},
   lobby:{display:grid?getComputedStyle(grid).display:"missing",columns:grid?getComputedStyle(grid).gridTemplateColumns:"",rect:rect(grid)},
   sidebar:{display:sidebar?getComputedStyle(sidebar).display:"missing",position:sidebar?getComputedStyle(sidebar).position:"",rect:rect(sidebar)},
   chat:{display:chat?getComputedStyle(chat).display:"missing",position:chat?getComputedStyle(chat).position:"",rect:rect(chat)},
   heroes:[...document.querySelectorAll("#jj-featured-games .jj-game-art img,#jj-casino-lobby .jj-game-art img")].map(x=>({src:x.getAttribute("src"),loaded:x.complete&&x.naturalWidth>0,extension:(x.currentSrc.split("?")[0].split(".").pop()||"").toLowerCase()}))
  };
 });
 const labels=["LOBBY","CAGE","LOUNGE","HITS","ACTIVITY","PROFILE"];
 if(shell.viewport.width!==390)report.errors.push("Viewport width was not 390px: "+JSON.stringify(shell.viewport));
 if(shell.viewport.documentWidth>392)report.errors.push("Lobby has horizontal overflow: "+JSON.stringify(shell.viewport));
 if(shell.dock.display!=="flex"||shell.dock.position!=="fixed")report.errors.push("Mobile dock is not fixed/visible: "+JSON.stringify(shell.dock));
 if(JSON.stringify(shell.dock.labels)!==JSON.stringify(labels))report.errors.push("Dock labels/order incorrect: "+JSON.stringify(shell.dock.labels));
 if(shell.dock.rect&&Math.abs(shell.dock.rect.bottom-shell.viewport.height)>3)report.errors.push("Dock is not anchored to viewport bottom: "+JSON.stringify(shell.dock.rect));
 const countCols=s=>(s||"").trim().split(/\s+/).length;
 if(shell.featured.display!=="grid"||countCols(shell.featured.columns)!==2)report.errors.push("Featured lobby cards are not two columns: "+JSON.stringify(shell.featured));
 if(shell.lobby.display!=="grid"||countCols(shell.lobby.columns)!==2)report.errors.push("Casino lobby cards are not two columns: "+JSON.stringify(shell.lobby));
 if(shell.heroes.some(x=>!x.loaded||x.extension==="svg"))report.errors.push("A lobby hero failed or uses SVG: "+JSON.stringify(shell.heroes.filter(x=>!x.loaded||x.extension==="svg")));
 await page.screenshot({path:"artifacts/mobile-lobby-390x844.png",fullPage:false});
 report.checks.push({name:"390px lobby shell, six-button dock, two-column game grids and raster hero images",result:report.errors.length?"FAIL":"PASS",shell});
 
 const sidebarToggle=page.locator("#jj-header .jj-sidebar-toggle");
 await sidebarToggle.click();
 await page.waitForFunction(()=>{
  const el=document.querySelector("#jj-sidebar"),r=el?.getBoundingClientRect();
  return !!el?.classList.contains("jj-drawer-open")&&!!r&&r.left>=-1&&r.right<=innerWidth+1;
 },undefined,{timeout:7000});
 const sidebarRect=await page.locator("#jj-sidebar").evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom}});
 if(sidebarRect.width<=0||sidebarRect.left< -2||sidebarRect.right>392)report.errors.push("Sidebar drawer is outside/clipped from viewport: "+JSON.stringify(sidebarRect));
 await page.screenshot({path:"artifacts/mobile-sidebar-drawer-390x844.png",fullPage:false});
 await page.locator("#jj-drawer-backdrop").click({position:{x:350,y:300}});
 await page.waitForFunction(()=>!document.querySelector("#jj-sidebar")?.classList.contains("jj-drawer-open"),undefined,{timeout:5000});
 report.checks.push({name:"Sidebar drawer open/close and viewport bounds",result:"PASS",rect:sidebarRect});

 const chatToggle=page.locator('#jj-mobile-nav .jj-mobile-tab[aria-label="Open lounge chat"]');
 await chatToggle.click();
 await page.waitForTimeout(250);
 const chatState=await page.evaluate(()=>{
  const el=document.querySelector("#jj-chat-panel"),r=el?.getBoundingClientRect();
  const toggle=document.querySelector('#jj-mobile-nav .jj-mobile-tab[aria-label="Open lounge chat"]');
  const backdrop=document.querySelector("#jj-drawer-backdrop");
  const box=toggle?.getBoundingClientRect();
  return {viewportWidth:innerWidth,open:!!el?.classList.contains("jj-drawer-open"),expanded:toggle?.getAttribute("aria-expanded"),rect:r?{left:r.left,right:r.right,width:r.width}:null,transform:el?getComputedStyle(el).transform:null,ariaHidden:el?.getAttribute("aria-hidden"),inert:!!el?.inert,backdropHidden:backdrop?.hidden,toggleBox:box?{x:box.x,y:box.y,width:box.width,height:box.height}:null,topAtToggle:box?document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.outerHTML?.slice(0,220):null};
 });
 if(!chatState.open||chatState.expanded!=="true"||!chatState.rect||chatState.rect.left<8||chatState.rect.right>chatState.viewportWidth-8)throw new Error("Mobile chat drawer state mismatch after tapping Lounge: "+JSON.stringify(chatState));
 const chatRect=await page.locator("#jj-chat-panel").evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom}});
 if(chatRect.width<=0||chatRect.left<8||chatRect.right>382)report.errors.push("Chat drawer is outside/clipped or leaves no backdrop hit area: "+JSON.stringify(chatRect));
 await page.screenshot({path:"artifacts/mobile-chat-drawer-390x844.png",fullPage:false});
 await page.locator("#jj-drawer-backdrop").click({position:{x:8,y:300}});
 await page.waitForFunction(()=>!document.querySelector("#jj-chat-panel")?.classList.contains("jj-drawer-open")&&document.querySelector('#jj-mobile-nav .jj-mobile-tab[aria-label="Open lounge chat"]')?.getAttribute("aria-expanded")==="false",undefined,{timeout:5000});
 report.checks.push({name:"Chat drawer open/close and viewport bounds",result:"PASS",rect:chatRect});

 await page.locator('#jj-casino-lobby button[data-launch="solos-stash"]').click();
 await page.waitForFunction(()=>{const root=document.querySelector("#jj-multi-cabinet"),win=root?.querySelector(".jj-multi-window");return !!root&&!root.hidden&&win?.dataset.game==="solos-stash";},undefined,{timeout:10000});
 await page.waitForFunction(()=>{
  const root=document.querySelector("#jj-multi-cabinet"),imgs=[...(root?.querySelectorAll(".jj-multi-symbol-image")||[])],cabinet=root?.querySelector(".jj-solo-cabinet-stage img");
  return imgs.length===20&&imgs.every(img=>img.complete&&img.naturalWidth>0)&&!!cabinet&&cabinet.complete&&cabinet.naturalWidth>0;
 },undefined,{timeout:10000});
 await page.locator("#jj-multi-cabinet .jj-multi-symbol-image").evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
 const solo=await page.evaluate(()=>{
  const root=document.querySelector("#jj-multi-cabinet"),win=root?.querySelector(".jj-multi-window"),close=root?.querySelector("[data-multi-close]");
  const w=win?.getBoundingClientRect(),b=close?.getBoundingClientRect(),cabinet=root?.querySelector(".jj-solo-cabinet-stage img");
  const imgs=[...root.querySelectorAll(".jj-multi-symbol-image")];
  return {
   viewport:{width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth},
   window:w?{left:w.left,right:w.right,top:w.top,bottom:w.bottom,width:w.width,height:w.height}:null,
   close:b?{left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height}:null,
   gridCells:root?.querySelectorAll(".jj-multi-reels .jj-multi-cell").length||0,
   loadedSymbols:imgs.filter(x=>x.complete&&x.naturalWidth>0).length,totalSymbols:imgs.length,
   symbolBoxes:imgs.slice(0,3).map(img=>{const r=img.getBoundingClientRect(),cell=img.closest(".jj-multi-cell")?.getBoundingClientRect();return {width:r.width,height:r.height,cellWidth:cell?.width||0,cellHeight:cell?.height||0,objectFit:getComputedStyle(img).objectFit};}),
   cabinetLoaded:!!cabinet&&cabinet.complete&&cabinet.naturalWidth>0
  };
 });
 if(solo.viewport.documentWidth>392)report.errors.push("Solo cabinet causes horizontal mobile overflow: "+JSON.stringify(solo.viewport));
 if(!solo.window||solo.window.width>392||solo.window.height>solo.viewport.height+2||solo.window.left< -2||solo.window.right>392)report.errors.push("Solo cabinet does not fit mobile viewport: "+JSON.stringify(solo.window));
 if(!solo.close||solo.close.width<=0||solo.close.height<=0||solo.close.left<0||solo.close.right>392||solo.close.top<0||solo.close.bottom>solo.viewport.height)report.errors.push("Solo close control is not tappable within mobile viewport: "+JSON.stringify(solo.close));
 if(solo.gridCells!==20||solo.loadedSymbols!==solo.totalSymbols||solo.totalSymbols!==20||!solo.cabinetLoaded||solo.symbolBoxes.some(b=>b.objectFit!=="contain"||b.width<b.cellWidth*.8||b.height<b.cellHeight*.8))report.errors.push("Solo mobile cabinet art/reel geometry failed: "+JSON.stringify(solo));
 await page.screenshot({path:"artifacts/mobile-solo-stash-390x844.png",fullPage:false});
 await page.locator("#jj-multi-cabinet [data-multi-close]").click();
 await page.waitForFunction(()=>document.querySelector("#jj-multi-cabinet").hidden,undefined,{timeout:5000});
 report.checks.push({name:"Solo's Stash cabinet, 20 original raster symbols and reachable close control on mobile",result:"PASS",state:solo});
 report.browserErrors=browserErrors;
 if(browserErrors.length)report.errors.push("Mobile browser errors: "+browserErrors.join(" | "));

 // Exercise the portrait/landscape tablet boundary that previously had competing shell rules.
 for(const width of [900,901,1023,1051]){
  const bp=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
  await bp.goto(site,{waitUntil:"domcontentloaded",timeout:60000});
  await bp.waitForSelector("#jj-featured-games .jj-game-card",{timeout:30000});
  const state=await bp.evaluate(()=>{
   const app=document.querySelector("#jj-app"),sidebar=document.querySelector("#jj-sidebar"),chat=document.querySelector("#jj-chat-panel"),dock=document.querySelector("#jj-mobile-nav");
   return {width:innerWidth,appDisplay:getComputedStyle(app).display,columns:getComputedStyle(app).gridTemplateColumns,
    sidebarDisplay:getComputedStyle(sidebar).display,sidebarVisibility:getComputedStyle(sidebar).visibility,
    chatDisplay:getComputedStyle(chat).display,chatVisibility:getComputedStyle(chat).visibility,
    dockDisplay:getComputedStyle(dock).display,dockPosition:getComputedStyle(dock).position};
  });
  const portrait=width<=900,tracks=state.columns.split(/\\s+/).map(parseFloat);
  if(portrait&&(state.appDisplay!=="block"||state.dockDisplay!=="flex"||state.sidebarVisibility!=="hidden"||state.chatVisibility!=="hidden"))
   report.errors.push("Portrait tablet "+width+"px must use the drawer + bottom-dock layout: "+JSON.stringify(state));
  if(!portrait&&(state.appDisplay!=="grid"||state.dockDisplay!=="none"||state.sidebarDisplay==="none"||state.chatDisplay==="none"))
   report.errors.push("Landscape tablet/desktop "+width+"px must use the three-column layout: "+JSON.stringify(state));
  if(width>=901&&width<=1023&&Math.abs(tracks[2]-205)>2)
   report.errors.push("Landscape tablet "+width+"px chat rail should be 205px: "+JSON.stringify(state));
  if(width>=1051&&(Math.abs(tracks[0]-200)>2||Math.abs(tracks[2]-260)>2))
   report.errors.push("Desktop "+width+"px shell should use a 200px navigation rail and 260px chat rail: "+JSON.stringify(state));
  report.checks.push({name:"Responsive shell at "+width+"px",result:report.errors.some(e=>e.includes(String(width)+"px"))?"FAIL":"PASS",state});
  await bp.close();
 }
 await page.close();
 await browser.close();
 fs.writeFileSync("artifacts/mobile-layout-report.json",JSON.stringify(report,null,2));
 if(report.errors.length){console.error(report.errors.join("\n"));process.exitCode=1;}else console.log(JSON.stringify(report,null,2));
})().catch(error=>{report.errors.push(error.stack||error.message);fs.writeFileSync("artifacts/mobile-layout-report.json",JSON.stringify(report,null,2));console.error(error);process.exit(1);});
