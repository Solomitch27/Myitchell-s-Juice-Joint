"use strict";
// Run with Playwright installed and DICE_QA_DIR set to a screenshot directory.
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const output = path.resolve(process.env.DICE_QA_DIR || path.join(root, "artifacts", "dice-qa"));
fs.mkdirSync(output, { recursive: true });
const types = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".png":"image/png", ".jpg":"image/jpeg", ".svg":"image/svg+xml", ".json":"application/json", ".woff2":"font/woff2" };
const server = http.createServer((req,res) => {
  let file;
  try { file = path.resolve(root, "." + decodeURIComponent(new URL(req.url, "http://localhost").pathname)); }
  catch { res.writeHead(400).end(); return; }
  if (file === root) file = path.join(root, "index.html");
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, data) => { if (err) res.writeHead(404).end(); else res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(data); });
});
(async () => {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const origin = "http://127.0.0.1:" + server.address().port;
    for (const [name, width, height, touch] of [["desktop",1440,900,false],["tablet",820,1180,true],["phone",375,812,true],["narrow",320,700,true]]) {
      const context = await browser.newContext({ viewport:{width,height}, hasTouch:touch, reducedMotion: name==="narrow" ? "reduce" : "no-preference" });
      const page = await context.newPage(), errors = [], failed = [];
      await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      page.on("pageerror", e => errors.push(e.message));
      page.on("response", r => { if (r.status() >= 400 && new URL(r.url()).origin === origin) failed.push(r.status()+" "+new URL(r.url()).pathname); });
      await page.goto(origin, { waitUntil:"domcontentloaded" });
      await page.locator("[data-jj-age-accept]").click();
      await page.locator("#jj-casino-lobby [data-launch='juice-joint-dice']").last().click();
      const dialog = page.locator("#jj-dice [role=dialog]");
      await dialog.waitFor({ state:"visible" });
      await page.evaluate(() => {
        const original = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = arr => arr instanceof Uint8Array && arr.length === 1 ? (arr[0] = 0, arr) : original(arr);
      });
      await page.locator("#jj-dice-stage, .jj-dice-stage").first().waitFor();
      await page.locator("#jj-dice-one").evaluate(img => img.decode());
      await page.locator("#jj-dice-two").evaluate(img => img.decode());
      await page.screenshot({ path:path.join(output,name+".png") });
      const overflow = await dialog.evaluate(el => el.scrollWidth > el.clientWidth + 1);
      assert.equal(overflow,false,name+" dialog horizontal overflow");
      await page.locator("#jj-dice-stake").fill("0");
      await page.locator("#jj-dice-add").click();
      assert.equal(await page.locator("#jj-dice-roll").isDisabled(),true);
      await page.locator("#jj-dice-stake").fill("10");
      await page.locator("#jj-dice-add").click();
      await page.locator("#jj-dice-market").selectOption("exact-2");
      await page.locator("#jj-dice-add").click();
      await page.locator("#jj-dice-roll").evaluate(el => { el.click(); el.click(); });
      await page.waitForFunction(() => document.querySelector("#jj-dice-message").textContent.includes("Rolled 1 + 1"));
      const state = await page.evaluate(() => ({
        balance: Math.round(JJ_WALLET.getBalance()*100), wins: JJ_WALLET.getTransactions().filter(t=>t.type==="WIN").length,
        bets: JJ_WALLET.getTransactions().filter(t=>t.type==="BET").length,
        history: document.querySelectorAll("#jj-dice-history li").length,
        stats: JJ_WALLET.getSessionStats(), vip:document.querySelector("#jj-dice-vip").textContent,
        images: [...document.querySelectorAll("#jj-dice img")].every(i=>i.complete && i.naturalWidth>0)
      }));
      assert.equal(state.balance,1035248); assert.equal(state.wins,1); assert.equal(state.bets,1);
      assert.equal(state.history,1); assert.equal(state.stats.count,1); assert.equal(state.images,true);
      await page.screenshot({ path:path.join(output,name+"-result.png") });
      await page.locator("#jj-dice-repeat").click();
      assert.equal(await page.locator("#jj-dice-ticket li").count(),2);
      await page.locator("#jj-dice-ticket button").first().click();
      assert.equal(await page.locator("#jj-dice-ticket li").count(),1);
      await page.locator("#jj-dice-clear").click();
      assert.equal(await page.locator("#jj-dice-roll").isDisabled(),true);
      await page.keyboard.press("Escape");
      assert.equal(await dialog.isVisible(),false);

      await page.locator("#jj-casino-lobby [data-launch='juice-joint-dice']").last().click();
      await dialog.waitFor({state:"visible"});
      assert.equal(await page.locator("#jj-dice-history li").count(),1);
      const timing = await page.evaluate(() => {
        const entries=performance.getEntriesByType("resource").filter(e=>e.name.includes("/assets/games/dice/"));
        return { resources:entries.length, bytes:entries.reduce((s,e)=>s+e.transferSize,0), durationMs:Math.round(entries.reduce((s,e)=>s+e.duration,0)) };
      });
      assert.deepEqual(errors,[],name+" page errors");
      assert.deepEqual(failed,[],name+" local HTTP failures");
      console.log(JSON.stringify({name,passed:true,state,timing,localHttpFailures:failed}));
      await context.close();
    }
  } finally { if(browser) await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
