"use strict";
const fs = require("node:fs");
const { chromium } = require("playwright");
const site = process.env.SITE_URL || "https://solomitch27.github.io/Myitchell-s-Juice-Joint/";
fs.mkdirSync("artifacts", { recursive: true });
const report = { site, checks: [], errors: [] };
const gameSource = fs.readFileSync("js/multi-slot-demo.js", "utf8");
const styleSource = fs.readFileSync("css/style.css", "utf8");
if (!gameSource.includes("duration=turbo?680:1450,stagger=turbo?28:92")) throw new Error("Couch Lock reel timing is not the calm staggered profile");
if (!styleSource.includes("jj-tumble-drop .38s ease-out")) throw new Error("Couch Lock tumble motion is not using the softened transition");


async function waitForDeployedBuild() {
  const index = fs.readFileSync("index.html", "utf8");
  const cssVersion = index.match(/css\/style\.css\?v=([^"]+)/)?.[1];
  const jsVersion = index.match(/js\/multi-slot-demo\.js\?v=([^"]+)/)?.[1];
  if (!cssVersion || !jsVersion) throw new Error("Could not read current CSS/JS cache versions from index.html");
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch(site, { cache: "no-store" });
      const html = await response.text();
      if (response.ok && html.includes(cssVersion) && html.includes(jsVersion)) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 10000));
  }
  throw new Error("GitHub Pages did not publish the current Couch Lock asset versions within five minutes");
}

async function inspectDevice(browser, name, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  const liveUrl = new URL(site);
  liveUrl.searchParams.set("visual-check", Date.now().toString());
  await page.goto(liveUrl.toString(), { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('#jj-featured-games [data-launch="couch-lock"]', { timeout: 30000 });
  await page.locator('#jj-featured-games [data-launch="couch-lock"]').first().click();
  await page.waitForFunction(() => {
    const root = document.querySelector("#jj-multi-cabinet");
    return root && !root.hidden;
  }, undefined, { timeout: 15000 });
  await page.waitForFunction(() => document.querySelectorAll("#jj-multi-cabinet .jj-multi-cell").length === 49, undefined, { timeout: 15000 });

  async function measure() {
    return page.evaluate(async () => {
      const atlas = new Image();
      atlas.src = new URL("assets/symbols/couch-lock-real-art.webp", location.href).href;
      await atlas.decode();
      const cells = [...document.querySelectorAll("#jj-multi-cabinet .jj-multi-cell")];
      const measurements = cells.map(cell => {
        const rect = cell.getBoundingClientRect();
        const art = cell.querySelector(".jj-multi-symbol-art");
        const style = art ? getComputedStyle(art) : null;
        return {
          width: Number(rect.width.toFixed(2)),
          height: Number(rect.height.toFixed(2)),
          artWidth: art ? Number(art.getBoundingClientRect().width.toFixed(2)) : 0,
          artHeight: art ? Number(art.getBoundingClientRect().height.toFixed(2)) : 0,
          backgroundImage: style?.backgroundImage || "",
          backgroundSize: style?.backgroundSize || ""
        };
      });
      const modal = document.querySelector("#jj-multi-cabinet .jj-multi-window");
      const frame = modal.querySelector(".jj-couch-cabinet-art");
      if (!frame || frame.hidden) throw new Error("Supplied Couch Lock cabinet artwork is missing or hidden");
      await frame.decode();
      const frameRect = frame.getBoundingClientRect();
      const mascot = modal.querySelector(".jj-couch-mascot");
      const headerBackground = getComputedStyle(modal.querySelector(".jj-multi-head")).backgroundImage;
      const boardRect = modal.querySelector(".jj-multi-reel-wrap").getBoundingClientRect();
      const artRect = modal.querySelector(".jj-multi-symbol-art").getBoundingClientRect();
      const down = modal.querySelector("#jj-multi-down");
      const up = modal.querySelector("#jj-multi-up");
      const downRect = down.getBoundingClientRect(), upRect = up.getBoundingClientRect();
      const downStyle = getComputedStyle(down), upStyle = getComputedStyle(up);
      const rect = modal.getBoundingClientRect();
      const selectors = [".jj-multi-head",".jj-multi-wallet",".jj-multi-reel-wrap",".jj-multi-message","#jj-bonus-stage","#jj-multi-pay-panel",".jj-multi-controls",".jj-auto-row",".jj-multi-foot",".jj-multi-note"];
      const sections = selectors.map(selector => {
        const el = modal.querySelector(selector);
        if (!el) return {selector, missing:true};
        const r = el.getBoundingClientRect(), style = getComputedStyle(el);
        return {selector, hidden:el.hidden, display:style.display, height:Number(r.height.toFixed(2)), top:Number((r.top-rect.top).toFixed(2)), scrollHeight:el.scrollHeight};
      });
      const root = document.querySelector("#jj-multi-cabinet");
      return {
        atlas: { width: atlas.naturalWidth, height: atlas.naturalHeight },
        cabinetFrame: {
          src: frame.currentSrc,
          naturalSize: [frame.naturalWidth,frame.naturalHeight],
          renderedSize: [Number(frameRect.width.toFixed(2)),Number(frameRect.height.toFixed(2))],
          visible: getComputedStyle(frame).display !== "none" && frameRect.width > 0 && frameRect.height > 0,
          aspectRatio: Number((frameRect.width/frameRect.height).toFixed(3)),
          mascotPresent: !!mascot,
          headerBackground
        },
        board: { width:Number(boardRect.width.toFixed(2)),height:Number(boardRect.height.toFixed(2)),symbolWidth:Number(artRect.width.toFixed(2)),symbolHeight:Number(artRect.height.toFixed(2)) },
        betAdjusters:{down:{width:Number(downRect.width.toFixed(2)),height:Number(downRect.height.toFixed(2)),position:downStyle.position,gridColumn:downStyle.gridColumn},up:{width:Number(upRect.width.toFixed(2)),height:Number(upRect.height.toFixed(2)),position:upStyle.position,gridColumn:upStyle.gridColumn}},
        sections,
        rootScroll:{height:root.scrollHeight,clientHeight:root.clientHeight},
        cellCount: measurements.length,
        cells: measurements,
        viewport: { width: innerWidth, height: innerHeight, documentWidth: document.documentElement.scrollWidth },
        modal: {
          x: Number(rect.x.toFixed(2)),
          y: Number(rect.y.toFixed(2)),
          width: Number(rect.width.toFixed(2)),
          height: Number(rect.height.toFixed(2)),
          scrollHeight: modal.scrollHeight,
          clientHeight: modal.clientHeight
        }
      };
    });
  }

  const before = await measure();
  const badCells = before.cells.filter(cell =>
    Math.abs(cell.artWidth - cell.artHeight) > 1 ||
    !cell.backgroundImage.includes("couch-lock-real-art.webp") ||
    cell.backgroundSize !== "400% 200%"
  );
  if (!before.cabinetFrame.src.includes("couch-lock-cabinet.png") || before.cabinetFrame.naturalSize[0] !== 1536 || before.cabinetFrame.naturalSize[1] !== 1024 || !before.cabinetFrame.visible) {
    report.errors.push(name + ": supplied Couch Lock cabinet artwork did not render at its original aspect ratio");
  }
  if (name === "mobile" && (before.cabinetFrame.aspectRatio < 3.5 || before.cabinetFrame.aspectRatio > 5.5)) {
    report.errors.push(name + ": mobile cabinet header is not cropped to a wide, undistorted brand strip");
  }
  if (name === "desktop" && (before.cabinetFrame.aspectRatio < 1.45 || before.cabinetFrame.aspectRatio > 1.55)) {
    report.errors.push(name + ": desktop cabinet artwork is distorted from its original 3:2 ratio");
  }
  if (Math.abs(before.board.symbolWidth-before.board.symbolHeight) > 1) {
    report.errors.push(name + ": reel symbol artwork is stretched instead of remaining square");
  }
  if (name === "mobile" && (before.betAdjusters.down.width < 60 || before.betAdjusters.up.width < 60 || before.betAdjusters.down.position !== "static" || before.betAdjusters.up.position !== "static")) {
    report.errors.push(name + ": mobile bet decrease/increase buttons are not full-size grid controls");
  }
  if (before.cabinetFrame.mascotPresent || before.cabinetFrame.headerBackground.includes("couch-lock-bulldog.svg")) {
    report.errors.push(name + ": legacy SVG dog is still rendered in the Couch Lock game header");
  }
  if (before.atlas.width !== 384 || before.atlas.height !== 192) {
    report.errors.push(name + ": sprite atlas dimensions were " + before.atlas.width + "×" + before.atlas.height);
  }
  if (before.cellCount !== 49 || badCells.length) {
    report.errors.push(name + ": " + badCells.length + " of " + before.cellCount + " reel cells failed square/art mapping checks");
  }
  if (before.viewport.documentWidth > before.viewport.width + 2) {
    report.errors.push(name + ": page has horizontal overflow");
  }
  if (before.modal.scrollHeight > before.modal.clientHeight + 4) {
    report.errors.push(name + ": cabinet requires vertical scrolling (" + before.modal.scrollHeight + "px content in " + before.modal.clientHeight + "px)");
  }
  if (before.rootScroll.height > before.rootScroll.clientHeight + 4) {
    report.errors.push(name + ": overlay root requires vertical scrolling");
  }
  await page.screenshot({ path: "artifacts/couch-lock-" + name + "-initial.png", fullPage: false });

  await page.locator("#jj-multi-spin").click();
  await page.waitForFunction(() => Number(document.querySelector("#jj-multi-spins")?.textContent || "0") >= 1, undefined, { timeout: 30000 });
  await page.waitForFunction(() => {
    const button = document.querySelector("#jj-multi-spin");
    return button && !button.disabled;
  }, undefined, { timeout: 30000 });
  const after = await measure();
  const badAfter = after.cells.filter(cell => Math.abs(cell.artWidth - cell.artHeight) > 1 || !cell.backgroundImage.includes("couch-lock-real-art.webp") || cell.backgroundSize !== "400% 200%");
  if (after.cellCount !== 49 || badAfter.length) report.errors.push(name + ": post-spin reel cells lost square geometry or atlas mapping");
  if (after.modal.scrollHeight > after.modal.clientHeight + 4) report.errors.push(name + ": post-spin cabinet requires vertical scrolling");
  if (after.rootScroll.height > after.rootScroll.clientHeight + 4) report.errors.push(name + ": post-spin overlay root requires vertical scrolling");
  await page.screenshot({ path: "artifacts/couch-lock-" + name + "-after-spin.png", fullPage: false });
  if (pageErrors.length) report.errors.push(name + ": browser exceptions: " + pageErrors.join(" | "));
  report.checks.push({ device: name, initial: before, afterSpin: after, browserExceptions: pageErrors });
  await context.close();
}

(async () => {
  await waitForDeployedBuild();
  const browser = await chromium.launch({ headless: true });
  try {
    await inspectDevice(browser, "mobile", {
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true
    });
    await inspectDevice(browser, "desktop", {
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      isMobile: false,
      hasTouch: false
    });
  } finally {
    await browser.close();
  }
  fs.writeFileSync("artifacts/couch-lock-visual-report.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ site: report.site, checks: report.checks.map(x => ({
    device: x.device,
    cells: x.initial.cellCount,
    atlas: x.initial.atlas,
    maxSymbolRatioDelta: Math.max(...x.initial.cells.map(c => Math.abs(c.artWidth-c.artHeight))), cabinetFrame: x.initial.cabinetFrame, board:x.initial.board,
    modalHeight: x.initial.modal.height,
    modalScrollHeight: x.initial.modal.scrollHeight
  })), errors: report.errors }, null, 2));
  if (report.errors.length) process.exit(1);
})().catch(error => {
  report.errors.push(error.stack || error.message);
  fs.writeFileSync("artifacts/couch-lock-visual-report.json", JSON.stringify(report, null, 2));
  console.error(error);
  process.exit(1);
});
