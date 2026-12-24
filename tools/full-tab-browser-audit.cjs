"use strict";
const fs = require("node:fs");
const { chromium } = require("playwright");
const base = process.env.SITE_URL || "http://127.0.0.1:8080/";
const out = "artifacts/full-tab-browser-audit";
fs.mkdirSync(out, { recursive: true });
const destinations = [
  { target: "casino", label: "Casino" }, { target: "sports", label: "Sportsbook" },
  { target: "live-casino", label: "Live Casino" }, { target: "cage", label: "The Cage" },
  { target: "bonus-hunt", label: "Promotions" }, { target: "vip", label: "VIP" },
  { target: "lounge", label: "Lounge Chat" }, { target: "recent-hits", label: "Recent Hits" },
  { target: "pitboss", label: "PitBoss 27" }
];
async function auditViewport(browser, name, viewport, mobile) {
  const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = { page: [], console: [], failedRequests: [], badResponses: [] };
  page.on("pageerror", e => errors.page.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.console.push(m.text()); });
  page.on("requestfailed", r => errors.failedRequests.push({ url: r.url(), error: r.failure()?.errorText || "request failed" }));
  page.on("response", r => { if (r.status() >= 400) errors.badResponses.push({ status: r.status(), url: r.url() }); });
  const result = { viewport: name, url: base, destinations: [], profile: null, errors };
  try {
    await page.goto(base, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.locator("#jj-main").waitFor({ state: "visible", timeout: 20000 });
    for (const item of destinations) {
      if (mobile && !(await page.locator("#jj-sidebar").evaluate(el => el.classList.contains("jj-drawer-open")))) {
        await page.locator('[data-drawer="sidebar"]').first().click();
        await page.waitForFunction(() => document.querySelector("#jj-sidebar")?.classList.contains("jj-drawer-open"));
      }
      const nav = page.locator('#jj-sidebar [data-section="' + item.target + '"]').first();
      if (!(await nav.count())) { result.destinations.push({ ...item, status: "missing-nav-control" }); continue; }
      await nav.click();
      await page.waitForTimeout(150);
      const state = await page.locator("#jj-main").evaluate(el => ({
        text: (el.innerText || "").trim().slice(0, 900),
        heading: el.querySelector("h1")?.innerText?.trim() || "",
        childCount: el.children.length,
        visible: !!el.getClientRects().length
      }));
      const pass = state.visible && state.childCount > 0 && state.text.length > 20 && !!state.heading;
      result.destinations.push({ ...item, status: pass ? "rendered" : "empty-or-unheaded", ...state });
      await page.screenshot({ path: out + "/" + name + "-" + item.target + ".png", fullPage: true });
      if (mobile) await page.keyboard.press("Escape").catch(() => {});
    }
    await page.locator("#jj-profile-button").click();
    const profile = await page.locator("#jj-main").evaluate(el => ({
      heading: el.querySelector("h1")?.innerText?.trim() || "",
      text: (el.innerText || "").trim().slice(0, 600),
      visible: !!el.getClientRects().length
    }));
    result.profile = { status: profile.visible && /PROFILE/i.test(profile.heading) ? "rendered" : "failed", ...profile };
    await page.screenshot({ path: out + "/" + name + "-profile.png", fullPage: true });
    if (mobile) {
      await page.locator('[data-drawer="sidebar"]').first().click().catch(() => {});
    }
    await page.locator('#jj-sidebar [data-section="casino"]').click().catch(async () => {
      await page.locator("#jj-profile-button").click();
    });
    const search = page.locator("#jj-game-search");
    if (await search.count()) {
      await search.fill("Couch Lock");
      const matches = await page.locator("#jj-casino-lobby .jj-game-card:visible").count();
      await search.fill("zz-no-such-game-zz");
      const emptyState = await page.locator("#jj-casino-lobby .jj-no-games").isVisible().catch(() => false);
      result.lobbySearch = { matches, emptyState, status: matches >= 1 && emptyState ? "passed" : "failed" };
    } else result.lobbySearch = { status: "missing-search" };
  } catch (error) { result.fatal = error.stack || error.message; }
  finally { await context.close(); }
  return result;
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  const report = { generatedAt: new Date().toISOString(), base, viewports: [] };
  try {
    report.viewports.push(await auditViewport(browser, "desktop-1440", { width: 1440, height: 1000 }, false));
    report.viewports.push(await auditViewport(browser, "mobile-390", { width: 390, height: 844 }, true));
  } finally { await browser.close(); }
  fs.writeFileSync(out + "/report.json", JSON.stringify(report, null, 2));
  const failures = [];
  for (const view of report.viewports) {
    if (view.fatal) failures.push(view.viewport + ": " + view.fatal);
    for (const item of view.destinations || []) if (item.status !== "rendered") failures.push(view.viewport + ": " + item.label + ": " + item.status);
    if (view.profile?.status !== "rendered") failures.push(view.viewport + ": Profile: " + (view.profile?.status || "not checked"));
    if (view.lobbySearch?.status !== "passed") failures.push(view.viewport + ": lobby search: " + (view.lobbySearch?.status || "not checked"));
    for (const group of ["page", "console", "failedRequests", "badResponses"]) {
      if (view.errors?.[group]?.length) failures.push(view.viewport + ": " + group + ": " + view.errors[group].length);
    }
  }
  console.log(JSON.stringify({
    viewports: report.viewports.map(v => ({
      viewport: v.viewport,
      destinations: v.destinations?.map(d => ({ label: d.label, status: d.status, heading: d.heading })),
      profile: v.profile?.status, lobbySearch: v.lobbySearch?.status, errors: v.errors
    })),
    failures
  }, null, 2));
  if (failures.length) process.exit(1);
})().catch(error => { console.error(error); process.exit(1); });
