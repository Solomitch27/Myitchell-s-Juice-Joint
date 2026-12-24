"use strict";
const fs = require("node:fs");
const { chromium } = require("playwright");
const site = process.env.SITE_URL || "https://solomitch27.github.io/Myitchell-s-Juice-Joint/";
fs.mkdirSync("artifacts", { recursive: true });
const report = { site, checks: [], errors: [] };

async function waitForBuild() {
  const source = fs.readFileSync("index.html", "utf8");
  const coreVersion = source.match(/css\/lounge-core\.bundle\.css\?v=([^"]+)/)?.[1];
  const featureVersion = source.match(/css\/lounge-feature\.bundle\.css\?v=([^"]+)/)?.[1];
  const appVersion = source.match(/js\/app\.js\?v=([^"]+)/)?.[1];
  const floorVersion = source.match(/js\/lounge-floor-simulation\.js\?v=([^"]+)/)?.[1];
  if (!coreVersion || !featureVersion || !appVersion || !floorVersion) throw new Error("Current lounge CSS bundle/app cache versions are missing.");
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch(site, { cache: "no-store" });
      const html = await response.text();
      if (response.ok && html.includes(coreVersion) && html.includes(featureVersion) && html.includes(appVersion) && html.includes(floorVersion)) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 10000));
  }
  throw new Error("GitHub Pages did not publish the current lounge build within five minutes.");
}

async function inspect(browser, name, viewport, mobile) {
  const compact = viewport.width <= 900;
  const phone = viewport.width <= 760;
  const tabletLandscape = viewport.width >= 901 && viewport.width <= 1050;
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: compact });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  const url = new URL(site);
  url.searchParams.set("lounge-visual-check", String(Date.now()));
  await page.goto(url.toString(), { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("#jj-featured-games .jj-game-card", { timeout: 30000 });
  await page.waitForFunction(() => document.querySelectorAll("#jj-featured-games .jj-game-card").length === 3);
  await page.waitForFunction(() => document.querySelectorAll("#jj-casino-lobby .jj-game-card").length === 6);
  // The first-visit acknowledgment intentionally blocks the lounge until accepted.
  const ageAccept = page.locator("[data-jj-age-accept]");
  if (await ageAccept.count()) {
    await ageAccept.focus();
    await page.keyboard.press("Tab");
    const focusTrapped = await page.evaluate(() => document.activeElement?.matches("[data-jj-age-accept]"));
    if (!focusTrapped) report.errors.push(name + ": 21+ acknowledgment did not contain keyboard focus.");
    await ageAccept.click();
  }
  await page.waitForSelector(".jj-age-gate", { state: "detached" });
  await page.waitForSelector("#jj-stream-redeem-code", { state: "attached" });
  const streamCodeDisabled = await page.locator("#jj-stream-redeem-code").isDisabled();
  const streamClaimStatus = await page.locator("#jj-stream-claim-status").textContent();
  if (!streamCodeDisabled || !streamClaimStatus.includes("SERVER REQUIRED")) report.errors.push(name + ": offline stream-code claims must be visibly disabled until the server is configured.");
  if (!await page.locator("#jj-rain-sidebar-timer").isHidden()) report.errors.push(name + ": no server Rain event should be shown while the API is unconfigured.");
  const stylesheets = await page.locator('link[rel="stylesheet"]').evaluateAll(nodes => nodes.map(node => new URL(node.href).pathname));
  if (stylesheets.length !== 2 || !stylesheets.some(path => path.endsWith("/css/lounge-core.bundle.css")) || !stylesheets.some(path => path.endsWith("/css/lounge-feature.bundle.css"))) report.errors.push(name + ": expected the two ordered lounge CSS bundles to load.");
  // Compact layouts hide chat in a drawer; open it before testing its tabs.
  if (compact) {
    await page.locator('#jj-mobile-nav [data-drawer="chat"]').click();
    await page.waitForFunction(()=>document.querySelector("#jj-chat-panel")?.classList.contains("jj-drawer-open"));
  }
  // Floor Activity is a separate, initially hidden tab. Open it before testing its roster.
  await page.locator(".jj-chat-tabs [data-chat-tab=ai]").click();
  await page.waitForSelector("#jj-floor-roster .jj-floor-player", { state: "visible", timeout: 15000 });
  await page.locator(".jj-chat-tabs [data-chat-tab=live]").click();
  if (compact) {
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>!document.querySelector("#jj-chat-panel")?.classList.contains("jj-drawer-open"));
  }
  const before = await page.evaluate(() => {
    const $ = selector => document.querySelector(selector);
    const rect = selector => { const r=$(selector).getBoundingClientRect(); return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),width:+r.width.toFixed(1),height:+r.height.toFixed(1)}; };
    const grid = getComputedStyle($("#jj-featured-games"));
    const columns = grid.gridTemplateColumns.split(" ").filter(Boolean).length;
    return {
      viewport:{width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth},
      header:rect("#jj-header"),main:rect("#jj-main"),hero:rect("#jj-lounge-banner"),
      cards:document.querySelectorAll("#jj-featured-games .jj-game-card").length,
      lobbyChipCount:document.querySelectorAll("#jj-casino-lobby .jj-game-chip").length,
      lobbyChips:[...document.querySelectorAll("#jj-casino-lobby .jj-game-chip")].map(el=>{const r=el.getBoundingClientRect(),img=el.querySelector("img");return {display:getComputedStyle(el).display,visibility:getComputedStyle(el).visibility,width:+r.width.toFixed(1),height:+r.height.toFixed(1),imageLoaded:!!img&&img.complete&&img.naturalWidth>0};}),
      resourceTabs:document.querySelectorAll("#jj-sidebar nav .jj-nav-item").length,
      profile:{display:getComputedStyle($("#jj-profile-button")).display,visibility:getComputedStyle($("#jj-profile-button")).visibility,rect:rect("#jj-profile-button")},
      cardColumns:columns,
      featuredDisplay:getComputedStyle($("#jj-featured-games")).display,
      featuredGrid:getComputedStyle($("#jj-featured-games")).gridTemplateColumns,
      featuredGridRect:rect("#jj-featured-games"),
      featuredCards:[...document.querySelectorAll("#jj-featured-games>.jj-game-card")].map(el=>({x:+el.getBoundingClientRect().x.toFixed(1),width:+el.getBoundingClientRect().width.toFixed(1),gridColumn:getComputedStyle(el).gridColumn,display:getComputedStyle(el).display})),
      lobbyColumns:getComputedStyle($("#jj-casino-lobby")).gridTemplateColumns.split(" ").filter(Boolean).length,
      sidebar:{display:getComputedStyle($("#jj-sidebar")).display,visibility:getComputedStyle($("#jj-sidebar")).visibility,rect:rect("#jj-sidebar")},
      sidebarLabels:[...document.querySelectorAll("#jj-sidebar .jj-nav-label")].map(el=>({text:el.textContent.trim(),clientWidth:el.clientWidth,scrollWidth:el.scrollWidth,clientHeight:el.clientHeight,scrollHeight:el.scrollHeight})),
      chat:{display:getComputedStyle($("#jj-chat-panel")).display,visibility:getComputedStyle($("#jj-chat-panel")).visibility,rect:rect("#jj-chat-panel")},
      mobileNav:{display:getComputedStyle($("#jj-mobile-nav")).display,rect:rect("#jj-mobile-nav")},
      mobileNavTabs:[...document.querySelectorAll("#jj-mobile-nav > button.jj-mobile-tab")].map(button=>button.getAttribute("data-section")||button.getAttribute("data-drawer")),
      chatComposer:{tag:$("#jj-chat-compose textarea")?.tagName,rows:$("#jj-chat-compose textarea")?.rows},
      floorSimulation:{label:$("#jj-chat-tabs [data-chat-tab=ai]")?.textContent||$(".jj-chat-tabs [data-chat-tab=ai]")?.textContent,count:$("#jj-floor-roster-count")?.textContent||$(".jj-floor-roster-count")?.textContent,players:document.querySelectorAll("#jj-floor-roster .jj-floor-player").length},
      navEmblems:[...document.querySelectorAll("#jj-mobile-nav .jj-mobile-emblem")].map(el=>({width:+el.getBoundingClientRect().width.toFixed(1),height:+el.getBoundingClientRect().height.toFixed(1),background:getComputedStyle(el).backgroundImage})),
      balance:$("#jj-wallet-balance")?.textContent?.trim(),
      desktopTypography:{gameTitle:$("#jj-featured-games .jj-game-info h3")?getComputedStyle($("#jj-featured-games .jj-game-info h3")).fontSize:null,gameDescription:$("#jj-featured-games .jj-game-description")?getComputedStyle($("#jj-featured-games .jj-game-description")).fontSize:null,chatText:$("#jj-live-chat")?getComputedStyle($("#jj-live-chat")).fontSize:null},
      bodyBackground:getComputedStyle(document.body).backgroundImage,
      mainBackground:getComputedStyle($("#jj-main")).backgroundImage,
      gameImages:[...document.querySelectorAll("#jj-featured-games .jj-game-art>img")].map(i=>({src:i.getAttribute("src")||i.currentSrc,complete:i.complete,naturalWidth:i.naturalWidth,objectFit:getComputedStyle(i).objectFit}))
    };
  });
  if (name === "tablet-landscape-1024" && (before.sidebar.rect.width < 190 || before.chat.rect.width < 230 || before.sidebarLabels.some(label=>label.clientWidth < 70))) report.errors.push(name + ": three-column tablet landscape rails are too narrow for readable navigation and chat.");
  if (name === "tablet-landscape-1024" && before.sidebarLabels.some(label=>label.scrollWidth>label.clientWidth+1)) report.errors.push(name + ": a tablet landscape sidebar label is clipped.");
  if (["phone-390","tablet-portrait-768"].includes(name) && before.mobileNavTabs.length !== 6) report.errors.push(name + ": mobile dock must show all six emblems, including Profile.");
  if (before.chatComposer.tag !== "TEXTAREA" || before.chatComposer.rows < 2) report.errors.push(name + ": lounge chat composer must be a multiline textarea.");
  if (before.floorSimulation.players !== 12 || !String(before.floorSimulation.count).includes("100") || before.floorSimulation.label !== "HOUSE SIMULATION") report.errors.push(name + ": the 100-character house floor simulation is missing or mislabeled.");
  if (compact && before.navEmblems.some(e=>e.width<38 || e.height<38 || !e.background.includes("luxury-casino-icon-grid.webp"))) report.errors.push(name + ": a mobile navigation emblem is clipped or missing its artwork.");
  if (before.viewport.documentWidth > before.viewport.width + 2) report.errors.push(name + ": horizontal page overflow ("+before.viewport.documentWidth+"px > "+before.viewport.width+"px).");
  if (before.cards !== 3) report.errors.push(name + ": expected three featured games, found "+before.cards+".");
  if (before.lobbyChipCount !== 6 || before.lobbyChips.some(chip=>chip.display==="none" || chip.visibility!=="visible" || chip.width<40 || chip.height<40 || !chip.imageLoaded)) report.errors.push(name + ": all six original casino lobby chip illustrations must be visible and load at usable size.");
  if (viewport.width >= 1280 && (parseFloat(before.desktopTypography.gameTitle)<15 || parseFloat(before.desktopTypography.gameDescription)<13 || parseFloat(before.desktopTypography.chatText)<13)) report.errors.push(name + ": desktop game and chat typography must meet readable minimum sizes.");
  if (before.resourceTabs !== 9) report.errors.push(name + ": expected all nine resource tabs, found "+before.resourceTabs+".");
  if (before.profile.display === "none" || before.profile.visibility === "hidden" || before.profile.rect.width < 1) report.errors.push(name + ": player profile control is not visible.");
  if (!before.bodyBackground.toLowerCase().includes("moody-luxurious-speakeasy-lounge.webp") || before.bodyBackground.toLowerCase().includes("midnight-juice-joint-casino-lounge")) report.errors.push(name + ": page background must use the speakeasy photo, never the replica screenshot.");
  if (before.mainBackground !== "none") report.errors.push(name + ": main content must reveal the shared page background without a second image layer.");
  const brokenImages = before.gameImages.filter(i=>!i.src || (i.complete && i.naturalWidth===0));
  if (brokenImages.length) report.errors.push(name + ": "+brokenImages.length+" featured game artwork image(s) failed to load.");
  if (before.gameImages.some(i=>i.objectFit!=="contain")) report.errors.push(name + ": game artwork should remain fully visible inside its card.");
  if (before.gameImages.some(i=>!i.src || new URL(i.src,site).origin!==new URL(site).origin)) report.errors.push(name + ": featured artwork should load from the project instead of an external image host.");
  const expectedColumns = viewport.width <= 1050 ? 2 : 3;
  if (before.cardColumns !== expectedColumns) report.errors.push(name + ": featured grid should use "+expectedColumns+" columns, found "+before.cardColumns+".");
  if (before.lobbyColumns !== expectedColumns) report.errors.push(name + ": full casino lobby should use "+expectedColumns+" columns, found "+before.lobbyColumns+".");
  if ((phone && viewport.width >= 371 || tabletLandscape) && before.featuredCards.length === 3) {
    const third=before.featuredCards[2],center=before.featuredGridRect.x+before.featuredGridRect.width/2;
    if (third.gridColumn !== "1 / -1" || Math.abs(third.x+third.width/2-center)>2) report.errors.push(name + ": the third featured pick should be centered beneath the two-column row.");
  }
  // Featured-card grid geometry is intentionally deferred; report it without blocking shell QA.
  if (compact && before.mobileNav.display !== "flex") report.errors.push(name + ": bottom navigation must render as a horizontal flex row, found "+before.mobileNav.display+".");
  if (compact && (before.mobileNav.rect.height < 64 || before.mobileNav.rect.height > 84 || Math.abs(before.mobileNav.rect.width-before.viewport.width)>2)) report.errors.push(name + ": bottom navigation must span the viewport in a compact 64–84px bar.");
  const navGeometry = await page.locator("#jj-mobile-nav .jj-mobile-tab").evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,width:r.width,y:r.y,height:r.height}}));
  if (compact && (navGeometry.length!==6 || navGeometry.some((n,i)=>i>0 && n.x<=navGeometry[i-1].x))) report.errors.push(name + ": six navigation emblems must occupy one left-to-right row.");
  const navTargets = await page.locator("#jj-mobile-nav .jj-mobile-tab").evaluateAll(nodes=>nodes.map(n=>n.getAttribute("data-section")||n.getAttribute("data-drawer")));
  if (compact && !navTargets.includes("profile")) report.errors.push(name + ": Profile must be available from the mobile dock.");
  if (compact && before.mobileNav.display === "none") report.errors.push(name + ": bottom navigation is hidden.");
  if (!compact && (before.sidebar.visibility === "hidden" || before.chat.visibility === "hidden")) report.errors.push(name + ": desktop side rails are hidden.");
  await page.screenshot({path:"artifacts/lounge-"+name+".png",fullPage:true});
  if (compact) {
    await page.locator('[data-drawer="sidebar"]').first().click();
    await page.waitForFunction(()=>document.querySelector("#jj-sidebar")?.classList.contains("jj-drawer-open"));
    const sidebarOpen = await page.locator("#jj-sidebar").evaluate(el=>getComputedStyle(el).visibility==="visible" && el.getAttribute("aria-hidden")==="false");
    if (!sidebarOpen) report.errors.push(name + ": navigation drawer did not open accessibly.");
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>!document.querySelector("#jj-sidebar")?.classList.contains("jj-drawer-open"));
    await page.locator('#jj-mobile-nav [data-drawer="chat"]').click();
    await page.waitForFunction(()=>document.querySelector("#jj-chat-panel")?.classList.contains("jj-drawer-open"));
    const chatOpen = await page.locator("#jj-chat-panel").evaluate(el=>getComputedStyle(el).visibility==="visible" && el.getAttribute("aria-hidden")==="false");
    if (!chatOpen) report.errors.push(name + ": Lounge bottom tab did not open chat accessibly.");
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>!document.querySelector("#jj-chat-panel")?.classList.contains("jj-drawer-open"));
  }
  await page.locator(compact ? '#jj-mobile-nav [data-section="cage"]' : '#jj-header .jj-header-wallet').click();
  await page.waitForFunction(()=>document.querySelector("#jj-main h1")?.textContent.includes("THE CAGE"));
  await page.locator(".jj-back-casino").click();
  await page.waitForSelector("#jj-featured-games .jj-game-card");
  await page.locator("#jj-game-search").fill("Couch Lock");
  const filtered = await page.locator("#jj-featured-games .jj-game-card:visible").count();
  if (filtered !== 1) report.errors.push(name + ": game search should leave one Couch Lock card, found "+filtered+".");
  await page.locator("#jj-game-search").fill("no-such-game");
  const emptyMessage = await page.locator("#jj-featured-games .jj-no-games").isVisible();
  if (!emptyMessage) report.errors.push(name + ": no-results message did not appear.");
  if (pageErrors.length) report.errors.push(name + ": browser exceptions: "+pageErrors.join(" | "));
  report.checks.push({device:name,metrics:before,filteredCards:filtered,emptyMessage,browserExceptions:pageErrors});
  await context.close();
}

(async()=>{
  await waitForBuild();
  const browser=await chromium.launch({headless:true});
  try {
    await inspect(browser,"phone-390",{width:390,height:844},true);
    await inspect(browser,"tablet-768",{width:768,height:1024},false);
    await inspect(browser,"tablet-820",{width:820,height:1180},false);
    await inspect(browser,"tablet-landscape-1024",{width:1024,height:768},false);
    await inspect(browser,"laptop-1280",{width:1280,height:800},false);
    await inspect(browser,"desktop-1440",{width:1440,height:900},false);
    await inspect(browser,"wide-1920",{width:1920,height:1080},false);
  } finally { await browser.close(); }
  fs.writeFileSync("artifacts/lounge-visual-report.json",JSON.stringify(report,null,2));
  console.log(JSON.stringify({site:report.site,checks:report.checks.map(x=>({device:x.device,viewport:x.metrics.viewport,columns:x.metrics.cardColumns,cards:x.metrics.cards,filteredCards:x.filteredCards,emptyMessage:x.emptyMessage})),errors:report.errors},null,2));
  if(report.errors.length)process.exit(1);
})().catch(error=>{
  report.errors.push(error.stack||error.message);
  fs.writeFileSync("artifacts/lounge-visual-report.json",JSON.stringify(report,null,2));
  console.error(error);
  process.exit(1);
});
