"use strict";
const { chromium } = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const types = {".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".json":"application/json"};
const server = http.createServer((req,res)=>{
  const pathname = decodeURIComponent(new URL(req.url,"http://localhost").pathname);
  const relative = pathname === "/" ? "/index.html" : pathname;
  const file = path.resolve(root, "." + relative);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  fs.readFile(file,(err,data)=>{ if(err){res.writeHead(404).end("not found");return;} res.writeHead(200,{"content-type":types[path.extname(file)]||"application/octet-stream"}).end(data); });
});
(async()=>{
 let browser;
 try {
  await new Promise(resolve=>server.listen(4173,"127.0.0.1",resolve));
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
  await page.goto("http://127.0.0.1:4173/",{waitUntil:"networkidle",timeout:60000});
  await page.evaluate(()=>{ if(!window.JJ_WALLET){window.JJ_WALLET={balance:10000,getBalance(){return this.balance},record(){},notify(){},creditWin(n){this.balance+=n}};} });
  await page.evaluate(()=>window.JJ_BLACKJACK?.open());
  const modal=page.locator("#jj-blackjack");
  if(!(await modal.isVisible())) throw new Error("Blackjack modal did not open from the game launch event.");
  for(let round=0;round<8;round++){
   await page.locator("#jj-bj-deal").click();
   const player=page.locator("#jj-bj-player-cards .jj-bj-card");
   const dealer=page.locator("#jj-bj-dealer-cards .jj-bj-card");
   if(await player.count()!==2 || await dealer.count()!==2) throw new Error("Initial deal did not render two cards for each hand.");
   if(await page.locator("#jj-bj-hit").isEnabled()) await page.locator("#jj-bj-stand").click();
   if(!(await page.locator("#jj-bj-deal").isEnabled())) throw new Error("Round did not return to the ready state.");
  }
  const aceMarkup=await page.evaluate(()=>{const el=document.createElement("div");el.className="jj-bj-card ace";el.innerHTML='<span class="jj-bj-corner top"><b>A</b><i>♠</i></span><span class="jj-bj-card-pip">♠</span><span class="jj-bj-corner bottom"><b>A</b><i>♠</i></span>';document.body.appendChild(el);const style=getComputedStyle(el);const pip=getComputedStyle(el.querySelector(".jj-bj-card-pip"));return {border:style.borderTopWidth,pipSize:pip.fontSize};});
  if(aceMarkup.pipSize!=="45px") throw new Error("Dedicated Ace face styling did not load.");
  if(errors.length) throw new Error("Browser errors: "+errors.join(" | "));
  console.log("PASS: launch, modal visibility, 8 deal/settle cycles, ready-state recovery, custom Ace styling, zero browser errors.");
 } catch(e){console.error(e);process.exitCode=1;}
 finally {if(browser)await browser.close();server.close();}
})();