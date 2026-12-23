const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const site = process.env.SITE_URL || "http://127.0.0.1:4173/";
let authModuleRequests = 0;
const authStub = [
  "let activeSession = null;",
  "const testAccount = { id: '00000000-0000-4000-8000-000000000001', gamerTag: 'LaunchTester', displayName: 'LaunchTester', wallet: { balance: 10000, vault_balance: 0, currency_code: 'SC' } };",
  "window.JJ_AUTH = {",
  " getSession: async () => activeSession,",
  " getAccount: async () => activeSession ? testAccount : null,",
  " signUp: async () => ({ user: {}, session: null, needsEmailConfirmation: true }),",
  " signIn: async () => { activeSession = { user: { id: testAccount.id } }; return { user: activeSession.user, session: activeSession, account: testAccount }; },",
  " signOut: async () => { activeSession = null; return true; },",
  " sendPasswordReset: async () => true,",
  " updatePassword: async () => ({ id: testAccount.id }),",
  " onAuthStateChange: () => () => {}",
  "};",
  "window.dispatchEvent(new Event('jj:authReady'));"
].join("\n");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/js/supabase-auth.js*", route => {
      authModuleRequests++;
      return route.fulfill({
        status: 200,
        contentType: "text/javascript",
        body: authStub
      });
    });
    await page.goto(site, { waitUntil: "domcontentloaded" });
    const ageAcknowledgment = page.locator("[data-jj-age-accept]");
    await ageAcknowledgment.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
    if (await ageAcknowledgment.isVisible()) await ageAcknowledgment.click();
    await page.waitForSelector("#jj-profile-button");
    await page.waitForTimeout(150);
    assert.equal(authModuleRequests, 0, "Supabase Auth must stay unloaded on the initial lobby.");
    assert.equal(await page.evaluate(() => !!window.JJ_AUTH), false, "Auth client must not initialize before Profile is opened.");
    await page.locator("#jj-profile-button").click();
    await page.waitForFunction(() => !!window.JJ_AUTH, undefined, { timeout: 5000 });
    assert.equal(authModuleRequests, 1, "Opening Profile should load the auth module once.");
    await page.waitForSelector("#jj-profile-form");

    assert.equal(await page.locator("#jj-profile-pin").count(), 0, "legacy PIN input must not exist");
    assert.equal(await page.locator("#jj-profile-email").getAttribute("type"), "email");
    assert.equal(await page.locator("#jj-profile-password").getAttribute("type"), "password");

    await page.locator("#jj-profile-tag").fill("LaunchTester");
    await page.locator("#jj-profile-email").fill("launch-test@example.com");
    await page.locator("#jj-profile-password").fill("LaunchTestPassword123");
    await page.locator("#jj-profile-confirm").fill("LaunchTestPassword123");
    await page.locator("#jj-account-register").click();
    await page.waitForFunction(() => document.querySelector("#jj-profile-status")?.textContent.includes("ACCOUNT CREATED"));
    assert.match(await page.locator("#jj-profile-status").textContent(), /confirm the address/i);

    await page.locator("#jj-profile-password").fill("LaunchTestPassword123");
    await page.locator("#jj-account-login").click();
    await page.waitForFunction(() => document.querySelector("#jj-profile-status")?.textContent.includes("SIGNED IN"));
    assert.match(await page.locator("#jj-account-heading").textContent(), /LaunchTester/);
    assert.match(await page.locator("#jj-account-summary").textContent(), /SUPABASE ACCOUNT WALLET/);
    assert.match(await page.locator("#jj-account-summary").textContent(), /separate local demo credits/);

    await page.locator("#jj-profile-password").fill("NewLaunchTestPassword456");
    await page.locator("#jj-account-password-update").click();
    await page.waitForFunction(() => document.querySelector("#jj-profile-status")?.textContent.includes("PASSWORD UPDATED"));

    await page.locator("#jj-account-logout").click();
    await page.waitForFunction(() => document.querySelector("#jj-profile-status")?.textContent.includes("SIGNED OUT"));
    await page.locator("#jj-account-reset").click();
    await page.waitForFunction(() => document.querySelector("#jj-profile-status")?.textContent.includes("If the address is registered"));

    assert.deepEqual(errors, [], "profile flow must not throw browser exceptions");
    console.log("Supabase profile UI passed: signup, sign-in, account display, password update, sign-out and password reset.");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
