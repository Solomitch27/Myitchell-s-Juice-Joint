"use strict";
const fs = require("node:fs");
const { chromium } = require("playwright");

const site = process.env.SITE_URL || "http://127.0.0.1:4173/";
const expectedGames = ["couch-lock", "solos-stash", "christmas-heist", "bio-hazard-1000", "snowball-blitz", "midnight-blackjack"];
const report = { site, capturedAt: new Date().toISOString(), viewports: [], errors: [] };
fs.mkdirSync("artifacts", { recursive: true });

async function inspect(browser, name, viewport, mobile) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(site, { waitUntil: "domcontentloaded", timeout: 60000 });
  const ageAccept = page.locator("[data-jj-age-accept]");
  if (await ageAccept.count() && await ageAccept.first().isVisible()) await ageAccept.first().click();
  await page.waitForSelector("#jj-featured-games .jj-game-card", { timeout: 30000 });
  await page.waitForFunction(() => Array.isArray(window.JJ_GAMES) && window.JJ_GAMES.length === 6, null, { timeout: 15000 });

  const before = await page.evaluate(expected => {
    const rect = selector => {
      const node = document.querySelector(selector);
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) };
    };
    const games = window.JJ_GAMES.map(game => ({ id: game.id, name: game.name, status: game.status }));
    const lobbyCards = [...document.querySelectorAll("#jj-casino-lobby .jj-game-card")];
    const featuredCards = [...document.querySelectorAll("#jj-featured-games .jj-game-card")];
    const gameCards = lobbyCards.map(card => {
      const image = card.querySelector(".jj-game-art img");
      const launch = card.querySelector("[data-launch]");
      return {
        id: card.dataset.game || launch?.dataset.launch || null,
        launchId: launch?.dataset.launch || null,
        image: image ? { src: image.getAttribute("src") || image.currentSrc, complete: image.complete, naturalWidth: image.naturalWidth } : null,
        disabled: !!launch?.disabled
      };
    });
    const navTabs = [...document.querySelectorAll("#jj-mobile-nav .jj-mobile-tab")].map(node => node.dataset.section || node.dataset.drawer || node.textContent.trim());
    const navEmblems = [...document.querySelectorAll("#jj-mobile-nav .jj-mobile-emblem")].map(node => [...node.classList].find(name => name.startsWith("emblem-")) || "missing");
    const navEmblemImages = [...document.querySelectorAll("#jj-mobile-nav .jj-mobile-emblem")].map(node => getComputedStyle(node).backgroundImage);
    const nav = document.querySelector("#jj-mobile-nav");
    return {
      viewport: { width: innerWidth, height: innerHeight, documentWidth: document.documentElement.scrollWidth },
      appDisplay: getComputedStyle(document.querySelector("#jj-app")).display,
      header: rect("#jj-header"), sidebar: rect("#jj-sidebar"), main: rect("#jj-main"), chat: rect("#jj-chat-panel"),
      mobileNav: nav ? { display: getComputedStyle(nav).display, visibility: getComputedStyle(nav).visibility, rect: rect("#jj-mobile-nav") } : null,
      registry: games,
      expectedRegistryIdsPresent: expected.every(id => games.some(game => game.id === id && game.status === "live")),
      lobbyCards: gameCards,
      featuredCount: featuredCards.length,
      featuredImagesLoaded: featuredCards.every(card => {
        const image = card.querySelector(".jj-game-art img");
        return !!image && image.complete && image.naturalWidth > 0;
      }),
      navTabs,
      navEmblems,
      navEmblemImages,
      expectedMobileNavOrder: JSON.stringify(navTabs) === JSON.stringify(["casino", "cage", "chat", "recent-hits", "pitboss", "profile"]),
      expectedMobileEmblems: ["emblem-lobby", "emblem-cage", "emblem-lounge", "emblem-hits", "emblem-activity", "emblem-profile"].every(name => navEmblems.includes(name)) && navEmblemImages.every(url => url.includes("opulent-gold-and-purple-casino-icons.webp"))
    };
  }, expectedGames);

  if (before.viewport.documentWidth > before.viewport.width + 2) report.errors.push(name + ": horizontal overflow");
  if (!before.expectedRegistryIdsPresent) report.errors.push(name + ": one or more required games are missing or not live");
  if (before.lobbyCards.length !== 6) report.errors.push(name + ": expected six lobby cards, found " + before.lobbyCards.length);
  if (before.lobbyCards.some(card => card.disabled)) report.errors.push(name + ": a lobby game launch control is disabled");
  if (before.lobbyCards.some(card => !card.image || !card.image.complete || card.image.naturalWidth < 1)) report.errors.push(name + ": a lobby cabinet image failed to load");
  if (before.featuredCount !== 3 || !before.featuredImagesLoaded) report.errors.push(name + ": featured floor must show three loaded game cards");

  const wideLayout = viewport.width >= 901;
  if (wideLayout) {
    if (before.appDisplay !== "grid") report.errors.push(name + ": desktop shell is not a CSS grid");
    if (!(before.sidebar && before.main && before.chat && before.sidebar.x < before.main.x && before.main.x < before.chat.x)) report.errors.push(name + ": desktop rails are missing or out of order");
    if (!before.header || Math.abs(before.header.height - (viewport.width >= 1051 ? 60 : 76)) > 2) report.errors.push(name + ": header height does not match the 60px desktop / 76px tablet-landscape shell");
    if (viewport.width >= 1051 && (!before.sidebar || Math.abs(before.sidebar.width - 200) > 2)) report.errors.push(name + ": desktop sidebar must be 200px wide");
    if (viewport.width >= 1051 && (!before.chat || Math.abs(before.chat.width - 260) > 2)) report.errors.push(name + ": desktop chat rail must be 260px wide");
    if (before.mobileNav && before.mobileNav.display !== "none") report.errors.push(name + ": mobile navigation should be hidden on wide layouts");
  } else {
    if (!before.mobileNav || before.mobileNav.display === "none" || before.mobileNav.visibility === "hidden") report.errors.push(name + ": compact bottom navigation is not visible");
    if (before.navTabs.length !== 6 || !before.expectedMobileNavOrder) report.errors.push(name + ": mobile navigation must be Lobby, Cage, Lounge, Hits, Activity and Profile in that order");
    if (!before.expectedMobileEmblems) report.errors.push(name + ": one or more of the six approved mobile emblems is missing");
    if (before.mobileNav?.rect?.width < viewport.width - 2) report.errors.push(name + ": mobile navigation does not span the viewport");
  }

  await page.screenshot({ path: "artifacts/lounge-shell-" + name + ".png", fullPage: true });

  if (viewport.width <= 900) {
    const sidebarToggle = page.locator('#jj-header [data-drawer="sidebar"]').first();
    if (await sidebarToggle.count() && await sidebarToggle.isVisible()) {
      await sidebarToggle.click();
      await page.waitForFunction(() => document.querySelector("#jj-sidebar")?.classList.contains("jj-drawer-open"), null, { timeout: 5000 });
      const sidebarOpen = await page.locator("#jj-sidebar").evaluate(node => getComputedStyle(node).visibility === "visible" && node.getAttribute("aria-hidden") === "false");
      if (!sidebarOpen) report.errors.push(name + ": sidebar drawer did not open accessibly");
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("#jj-sidebar")?.classList.contains("jj-drawer-open"), null, { timeout: 5000 });
    } else report.errors.push(name + ": accessible sidebar drawer toggle is missing");

    let chatToggle = page.locator('#jj-mobile-nav [data-drawer="chat"]').first();
    if (!(await chatToggle.count())) chatToggle = page.locator('#jj-header [data-drawer="chat"]').first();
    if (await chatToggle.count() && await chatToggle.isVisible()) {
      await chatToggle.click();
      await page.waitForFunction(() => document.querySelector("#jj-chat-panel")?.classList.contains("jj-drawer-open"), null, { timeout: 5000 });
      const chatOpen = await page.locator("#jj-chat-panel").evaluate(node => getComputedStyle(node).visibility === "visible" && node.getAttribute("aria-hidden") === "false");
      if (!chatOpen) report.errors.push(name + ": chat drawer did not open accessibly");
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("#jj-chat-panel")?.classList.contains("jj-drawer-open"), null, { timeout: 5000 });
    } else report.errors.push(name + ": accessible chat drawer toggle is missing");

    const profileTab = page.locator('#jj-mobile-nav [data-section="profile"]').first();
    if (await profileTab.count()) {
      await profileTab.click();
      await page.waitForFunction(() => document.querySelector("#jj-main h1")?.textContent.includes("MY PROFILE"), null, { timeout: 10000 });
      const profilePageVisible = await page.locator("#jj-main h1").textContent();
      if (!profilePageVisible.includes("MY PROFILE")) report.errors.push(name + ": Profile dock item did not open the profile page");
      await page.locator(".jj-back-casino").click();
      await page.waitForSelector("#jj-featured-games .jj-game-card");
    } else report.errors.push(name + ": Profile dock item is missing");
  }

  report.viewports.push({ name, metrics: before, pageErrors });
  if (pageErrors.length) report.errors.push(name + ": browser exceptions: " + pageErrors.join(" | "));
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    await inspect(browser, "phone-390", { width: 390, height: 844 }, true);
    await inspect(browser, "tablet-768", { width: 768, height: 1024 }, true);
    await inspect(browser, "tablet-landscape-1024", { width: 1024, height: 768 }, false);
    await inspect(browser, "desktop-1280", { width: 1280, height: 900 }, false);
    await inspect(browser, "desktop-1440", { width: 1440, height: 900 }, false);
    await inspect(browser, "wide-1920", { width: 1920, height: 1080 }, false);
  } finally { await browser.close(); }
  fs.writeFileSync("artifacts/lounge-shell-launch-report.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify({
    result: report.errors.length ? "FAIL" : "PASS",
    viewports: report.viewports.map(item => ({
      name: item.name, width: item.metrics.viewport.width, documentWidth: item.metrics.viewport.documentWidth,
      games: item.metrics.lobbyCards.length, featured: item.metrics.featuredCount
    })),
    errors: report.errors
  }, null, 2));
  if (report.errors.length) process.exitCode = 1;
})().catch(error => {
  report.errors.push(error.stack || error.message);
  fs.writeFileSync("artifacts/lounge-shell-launch-report.json", JSON.stringify(report, null, 2));
  console.error(error);
  process.exitCode = 1;
});
