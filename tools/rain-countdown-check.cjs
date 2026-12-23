"use strict";
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const site = process.env.SITE_URL || "http://127.0.0.1:4173/";

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const serverPage = await browser.newPage();
    await serverPage.addInitScript(() => { window.JJ_API_BASE = "https://api.test"; });
    await serverPage.route("https://api.test/api/**", route => {
      const path = new URL(route.request().url()).pathname;
      const body = path === "/api/events"
        ? { codes: [], rain: { amount: 500, expires_at: Date.now() + 60000 }, bounties: [] }
        : path === "/api/chat" ? { messages: [] }
        : path === "/api/presence" ? { online: 0, players: [] }
        : path === "/api/raffle" ? { raffles: [] } : {};
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    });
    await serverPage.goto(site, { waitUntil: "domcontentloaded" });
    await serverPage.waitForFunction(() => {
      const timer = document.querySelector("#jj-rain-countdown");
      const side = document.querySelector("#jj-rain-sidebar-timer");
      return timer && side && !side.hidden && side.textContent.includes("LIVE SERVER DROP");
    }, undefined, { timeout: 10000 });
    const server = await serverPage.evaluate(() => ({
      countdown: document.querySelector("#jj-rain-countdown")?.textContent,
      sidebar: document.querySelector("#jj-rain-sidebar-timer")?.textContent
    }));
    const serverSeconds = Number(server.countdown?.match(/\d+/)?.[0] || 0);
    assert.ok(serverSeconds > 20 && serverSeconds <= 60, "server millisecond expiry must render a real 60-second countdown");
    assert.match(server.sidebar, /LIVE SERVER DROP/);

    const localPage = await browser.newPage();
    await localPage.addInitScript(() => {
      localStorage.setItem("jj_stream_events_v1", JSON.stringify({
        code: null, rain: { amount: 500, expiresAt: Date.now() + 60000 },
        bounty: null, raffle: null, history: []
      }));
    });
    await localPage.goto(site, { waitUntil: "domcontentloaded" });
    await localPage.waitForTimeout(1200);
    const local = await localPage.evaluate(() => ({
      hidden: document.querySelector("#jj-rain-sidebar-timer")?.hidden,
      sidebar: document.querySelector("#jj-rain-sidebar-timer")?.textContent
    }));
    assert.equal(local.hidden, false, "local preview rain must not be hidden by a competing server timer");
    assert.match(local.sidebar, /COMMUNITY RAIN/);
    console.log(JSON.stringify({ server, local, errors: [] }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
