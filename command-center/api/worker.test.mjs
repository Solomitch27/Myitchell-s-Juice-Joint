import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";
import { isForgeBrowserEnabled, validateForgeBrowserTarget, resolvePublicHostname, fetchPublicForgePage, runForgeBrowserResearch } from "./forge-browser.js";

class MockStatement {
  constructor(db, sql) { this.db = db; this.sql = sql; this.values = []; }
  bind(...values) { this.values = values; return this; }
  async first() {
    if (this.sql.includes("SELECT COUNT(*) AS total FROM cc_case_items WHERE case_id=? AND id IN (?,?)")) {
      const rows=[this.db.caseItems.get(this.values[1]),this.db.caseItems.get(this.values[2])].filter(row=>row&&row.case_id===this.values[0]);
      return {total:rows.length};
    }
    if (this.sql.includes("FROM cc_cases WHERE id=?")) return this.db.cases.get(this.values[0]) || null;
    if (this.sql.includes("SELECT hits, reset_at FROM cc_rate_limits")) return this.db.limits.get(this.values[0]) || null;
    if (this.sql.includes("FROM cc_snips WHERE id=?")) return this.db.snipRow || null;
    if (this.sql.includes("FROM cc_case_items WHERE id=?")) return this.db.caseItems.get(this.values[0]) || null;
    if (this.sql.includes("FROM cc_case_item_files WHERE item_id=? AND file_id=?")) return [...this.db.caseAttachments.values()].find(row => row.item_id === this.values[0] && row.file_id === this.values[1]) || null;
    if (this.sql.includes("FROM cc_case_item_files WHERE id=?")) return this.db.caseAttachments.get(this.values[0]) || null;
    if (this.sql.includes("FROM cc_files WHERE id=?")) return this.db.projectFileRow || null;
    if (this.sql.includes("FROM cc_ai_routing WHERE agent_id=?")) return this.db.aiRouting.get(this.values[0]) || null;
    if (this.sql.includes("FROM cc_ai_usage") && this.sql.includes("SUM(input_tokens + output_tokens)")) return { total: this.db.aiUsage.filter(row => row.agent_id === this.values[0]).reduce((sum, row) => sum + row.input_tokens + row.output_tokens, 0) };
    if (this.sql.includes("FROM cc_browser_runs") && this.sql.includes("SUM(duration_ms)")) return { total: this.db.browserRuns.filter(row => row.created_at >= this.values[0]).reduce((sum, row) => sum + row.duration_ms, 0) };
    if (this.sql.includes("FROM cc_browser_run_locks")) return this.db.browserLock;
    if (this.sql.includes("FROM cc_memory") && this.sql.includes("COUNT(*)")) return { total: this.db.memory.size };
    if (this.sql.includes("FROM cc_memory WHERE id=?")) return this.db.memory.get(this.values[0]) || null;
    return null;
  }
  async all() {
    if (this.sql.includes("FROM cc_cases c LEFT JOIN cc_case_items")) return {results:[...this.db.cases.values()].map(row=>({...row,item_count:[...this.db.caseItems.values()].filter(item=>item.case_id===row.id).length}))};
    if (this.sql.includes("FROM cc_case_items WHERE case_id=?")) return {results:[...this.db.caseItems.values()].filter(row=>row.case_id===this.values[0]).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)))};
    if (this.sql.includes("FROM cc_case_links WHERE case_id=?")) return {results:[...this.db.caseLinks.values()].filter(row=>row.case_id===this.values[0])};
    if (this.sql.includes("FROM cc_case_item_files a JOIN cc_files")) return {results:[]};
    if (this.sql.includes("FROM cc_ai_routing")) return { results: [...this.db.aiRouting.values()] };
    if (this.sql.includes("FROM cc_ai_usage")) return { results: [] };
    if (this.sql.includes("FROM cc_memory")) return { results: [...this.db.memory.values()].sort((a,b) => Number(b.pinned)-Number(a.pinned) || String(b.updated_at).localeCompare(String(a.updated_at))).slice(0, Number(this.values[0]) || 120) };
    return { results: this.sql.includes("FROM cc_files") && this.db.projectFileRow ? [this.db.projectFileRow] : [] };
  }
  async run() {
    this.db.calls.push({ sql: this.sql, values: this.values });
    const now=new Date().toISOString();
    if (this.sql.startsWith("INSERT INTO cc_cases")) this.db.cases.set(this.values[0],{id:this.values[0],title:this.values[1],summary:this.values[2],status:"active",created_at:now,updated_at:now});
    if (this.sql.startsWith("UPDATE cc_cases SET title=")) { const row=this.db.cases.get(this.values[3]); if(row)Object.assign(row,{title:this.values[0],summary:this.values[1],status:this.values[2],updated_at:now}); }
    if (this.sql.startsWith("UPDATE cc_cases SET updated_at=")) { const row=this.db.cases.get(this.values[0]); if(row)row.updated_at=now; }
    if (this.sql.startsWith("INSERT INTO cc_case_items")) this.db.caseItems.set(this.values[0],{id:this.values[0],case_id:this.values[1],item_type:this.values[2],title:this.values[3],body:this.values[4],source_url:this.values[5],source_title:this.values[6],status:this.values[7],assigned_agent:this.values[8],created_at:now,updated_at:now});
    if (this.sql.startsWith("UPDATE cc_case_items SET")) { const row=this.db.caseItems.get(this.values[6]); if(row)Object.assign(row,{title:this.values[0],body:this.values[1],source_url:this.values[2],source_title:this.values[3],status:this.values[4],assigned_agent:this.values[5],updated_at:now}); }
    if (this.sql.startsWith("INSERT INTO cc_case_links")) this.db.caseLinks.set(this.values[0],{id:this.values[0],case_id:this.values[1],from_item_id:this.values[2],to_item_id:this.values[3],relationship:this.values[4],created_at:now});
    if (this.sql.startsWith("INSERT INTO cc_rate_limits")) this.db.limits.set(this.values[0], { hits: 1, reset_at: this.values[1] });
    if (this.sql.startsWith("INSERT INTO cc_ai_routing")) this.db.aiRouting.set(this.values[0], { agent_id: this.values[0], provider: this.values[1], model: this.values[2], monthly_token_limit: this.values[3] });
    if (this.sql.startsWith("INSERT INTO cc_ai_usage")) this.db.aiUsage.push({ agent_id: this.values[0], provider: this.values[1], model: this.values[2], input_tokens: this.values[3], output_tokens: this.values[4] });
    let changes = 1;
    if (this.sql.startsWith("INSERT INTO cc_browser_run_locks")) {
      if (this.db.browserLock && this.db.browserLock.locked_until >= this.values[2]) changes = 0;
      else this.db.browserLock = { lock_key: "global", lock_token: this.values[0], locked_until: this.values[1] };
    }
    if (this.sql.startsWith("DELETE FROM cc_browser_run_locks")) {
      if (this.db.browserLock?.lock_token === this.values[0]) this.db.browserLock = null;
      else changes = 0;
    }
    if (this.sql.startsWith("INSERT INTO cc_browser_runs")) this.db.browserRuns.push({ agent_id: this.values[0], hostname: this.values[1], status: this.values[2], duration_ms: this.values[3], summary: this.values[4], created_at: new Date().toISOString() });
    if (this.sql.startsWith("INSERT INTO cc_memory")) {
      const now = new Date().toISOString();
      this.db.memory.set(this.values[0], { id: this.values[0], title: this.values[1], body: this.values[2], category: this.values[3], pinned: this.values[4], created_at: now, updated_at: now });
    }
    if (this.sql.startsWith("UPDATE cc_memory SET")) {
      const row = this.db.memory.get(this.values[4]);
      if (row) Object.assign(row, { title: this.values[0], body: this.values[1], category: this.values[2], pinned: this.values[3], updated_at: new Date().toISOString() });
    }
    if (this.sql.startsWith("DELETE FROM cc_memory")) this.db.memory.delete(this.values[0]);
    if (this.sql.startsWith("INSERT INTO cc_case_item_files")) this.db.caseAttachments.set(this.values[0], { id:this.values[0], item_id:this.values[1], file_id:this.values[2] });
    if (this.sql.startsWith("DELETE FROM cc_case_item_files")) this.db.caseAttachments.delete(this.values[0]);
    if (this.sql.startsWith("INSERT INTO cc_files")) this.db.projectFileRow = { id: this.db.lastId + 1, object_key: this.values[0], file_name: this.values[1], category: this.values[2], notes: this.values[3], mime_type: this.values[4], size_bytes: this.values[5], inspection: "", created_at: new Date().toISOString() };
    if (this.sql.startsWith("UPDATE cc_files SET notes=") && this.db.projectFileRow) this.db.projectFileRow.notes = this.values[0];
    if (this.sql.startsWith("UPDATE cc_files SET inspection=") && this.db.projectFileRow) this.db.projectFileRow.inspection = this.values[0];
    if (this.sql.startsWith("DELETE FROM cc_files")) this.db.projectFileRow = null;
    if (this.sql.startsWith("UPDATE cc_rate_limits")) {
      const row = this.db.limits.get(this.values[0]);
      if (row) row.hits += 1;
    }
    return { meta: { last_row_id: ++this.db.lastId, changes } };
  }
}
class MockD1 {
  constructor() { this.calls = []; this.limits = new Map(); this.aiRouting = new Map(); this.aiUsage = []; this.memory = new Map(); this.browserRuns = []; this.browserLock = null; this.lastId = 0; this.snipRow = null; this.projectFileRow = null; this.caseItems = new Map(); this.caseAttachments = new Map(); this.cases = new Map(); this.caseLinks = new Map(); }
  prepare(sql) { return new MockStatement(this, sql); }
}
const env = () => ({ ALLOWED_ORIGIN: "https://solomitch27.github.io", CC_OWNER_TOKEN: "test-owner-token-with-at-least-32-characters", OPENAI_API_KEY: "test-key", CC_DB: new MockD1() });
const request = (path, options = {}) => new Request("https://worker.test" + path, {
  ...options,
  headers: { Origin: "https://solomitch27.github.io", ...(options.headers || {}) }
});
const ownerHeaders = { Authorization: "Bearer test-owner-token-with-at-least-32-characters", "Content-Type": "application/json" };

test("health is public and reports configuration without exposing secrets", async () => {
  const response = await worker.fetch(request("/api/health"), env());
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(body, { ok: true, openaiConfigured: true, anthropicConfigured: false, geminiConfigured: false, databaseConfigured: true, ownerAuthConfigured: true, githubReadConfigured: true, webSearchEnabled: true, codeExecutionEnabled: true, browserAutomationConfigured: false, githubWriteConfigured: false, screenshotStorageConfigured: false, projectLibraryStorageConfigured: false });
  assert.equal(JSON.stringify(body).includes("test-key"), false);
});

test("protected endpoints reject requests without the owner token", async () => {
  const response = await worker.fetch(request("/api/tasks"), env());
  assert.equal(response.status, 401);
  assert.match((await response.json()).error, /authentication required/i);
});

test("JSON parser rejects malformed and non-object payloads", async () => {
  for (const body of ["{", "[]", "null"]) {
    const response = await worker.fetch(request("/api/war-room/run", { method: "POST", headers: ownerHeaders, body }), env());
    assert.equal(response.status, 400);
  }
});

test("JSON parser enforces its byte limit while streaming chunked requests", async () => {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('{"prompt":"' + "x".repeat(13000)));
      controller.close();
    }
  });
  const response = await worker.fetch(request("/api/war-room/run", {
    method: "POST",
    headers: { Authorization: ownerHeaders.Authorization, "Content-Type": "application/json" },
    body: stream,
    duplex: "half"
  }), env());
  assert.equal(response.status, 413);
  assert.match((await response.json()).error, /too large/i);
});



test("Forge Browser is disabled unless its binding, explicit enable flag, and egress gate are all present", async () => {
  assert.equal(isForgeBrowserEnabled({ FORGE_BROWSER_ENABLED: "true", FORGE_BROWSER: {} }), false);
  assert.equal(isForgeBrowserEnabled({ FORGE_BROWSER_ENABLED: "true", FORGE_BROWSER_EGRESS_GUARD: "verified" }), false);
  assert.equal(isForgeBrowserEnabled({ FORGE_BROWSER: {}, FORGE_BROWSER_EGRESS_GUARD: "verified" }), false);
  assert.equal(isForgeBrowserEnabled({ FORGE_BROWSER: {}, FORGE_BROWSER_ENABLED: "true", FORGE_BROWSER_EGRESS_GUARD: "verified" }), true);
  await assert.rejects(
    runForgeBrowserResearch({ FORGE_BROWSER: {} }, { url: "https://www.cloudflare.com", focus: "test" }, "architect"),
    /Forge Browser is disabled/
  );
});

test("Forge Browser URL policy permits public HTTPS hosts and blocks local, IP, credential, and nonstandard-port targets", () => {
  const target = validateForgeBrowserTarget("https://developers.cloudflare.com/browser-run/?source=forge#top");
  assert.equal(target.hostname, "developers.cloudflare.com");
  assert.equal(target.url, "https://developers.cloudflare.com/browser-run/?source=forge");
  for (const url of [
    "http://developers.cloudflare.com",
    "https://localhost",
    "https://service.localhost",
    "https://database.internal",
    "https://printer.local",
    "https://127.0.0.1",
    "https://10.0.0.12",
    "https://[::1]",
    "https://user:pass@github.com",
    "https://github.com:8443",
    "https://metadata.google.internal"
  ]) {
    assert.throws(() => validateForgeBrowserTarget(url), undefined, url);
  }
});

test("Forge Browser fetch uses redirect:error, accepts HTML only, and enforces the page-size ceiling", async () => {
  let fetchOptions;
  const html = await fetchPublicForgePage("https://public.example.com", async (_url, options) => {
    fetchOptions = options;
    return new Response("<html><head><title>Safe</title></head><body>ok</body></html>", {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" }
    });
  });
  assert.equal(fetchOptions.redirect, "error");
  assert.equal(fetchOptions.method, "GET");
  assert.equal(html.status, 200);
  assert.match(html.html, /<title>Safe<\/title>/);
  await assert.rejects(fetchPublicForgePage("https://public.example.com", async () =>
    new Response("redirect", { status: 302, headers: { "content-type": "text/html" } })
  ), /could not be fetched safely/i);
  await assert.rejects(fetchPublicForgePage("https://public.example.com", async () =>
    new Response("not html", { status: 200, headers: { "content-type": "application/json" } })
  ), /only inspects HTML/i);
  await assert.rejects(fetchPublicForgePage("https://public.example.com", async () =>
    new Response("x".repeat(1_500_001), { status: 200, headers: { "content-type": "text/html" } })
  ), /1.5 MB inspection limit/i);
});

test("Forge Browser DNS preflight accepts only public A and AAAA answers with bounded, non-redirecting requests", async () => {
  const observed = [];
  const dnsResponse = body => new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/dns-json" }
  });
  const fakeFetch = async (endpoint, options) => {
    observed.push({ endpoint, options });
    const type = new URL(endpoint).searchParams.get("type");
    const answer = type === "A"
      ? [{ type: 1, data: "104.16.132.229" }]
      : [{ type: 28, data: "2606:4700:4700::1111" }];
    return dnsResponse({ Status: 0, Answer: answer });
  };
  const results = await resolvePublicHostname("developers.cloudflare.com", fakeFetch);
  assert.equal(results.length, 2);
  assert.equal(observed.length, 2);
  for (const call of observed) {
    assert.equal(call.options.method, "GET");
    assert.equal(call.options.redirect, "error");
    assert.ok(call.options.signal, "DNS requests must have an abort timeout");
  }
  const privateFetch = async endpoint => {
    const type = new URL(endpoint).searchParams.get("type");
    return dnsResponse({
      Status: 0,
      Answer: type === "A" ? [{ type: 1, data: "10.12.0.4" }] : []
    });
  };
  await assert.rejects(resolvePublicHostname("rebound.example.net", privateFetch), /private, reserved, or non-public/);
  const mappedFetch = async endpoint => dnsResponse({
    Status: 0,
    Answer: new URL(endpoint).searchParams.get("type") === "AAAA"
      ? [{ type: 28, data: "fd12::1" }]
      : [{ type: 1, data: "104.16.132.229" }]
  });
  await assert.rejects(resolvePublicHostname("ipv6-private.example.net", mappedFetch), /private, reserved, or non-public/);
  await assert.rejects(resolvePublicHostname("redirect.example.net", async () => {
    throw new Error("redirect blocked");
  }), /timed out or attempted a redirect/);
  await assert.rejects(resolvePublicHostname("wrong-type.example.net", async () =>
    new Response("{}", { status: 200, headers: { "content-type": "text/plain" } })
  ), /unexpected response/);
  await assert.rejects(resolvePublicHostname("bad-json.example.net", async () =>
    new Response("not-json", { status: 200, headers: { "content-type": "application/json" } })
  ), /invalid data/);
});


test("Forge Browser runs a same-host static inspection, blocks other requests, closes, and audits", async () => {
  const runtime = env();
  runtime.FORGE_BROWSER_ENABLED = "true";
  runtime.FORGE_BROWSER_EGRESS_GUARD = "verified";
  runtime.FORGE_BROWSER = {};
  const events = {};
  const aborted = [];
  let browserClosed = false, javascriptEnabled = true, interceptionEnabled = false, launchOptions = null, suppliedHtml = "";
  const page = {
    setDefaultNavigationTimeout() {},
    setDefaultTimeout() {},
    async setJavaScriptEnabled(value) { javascriptEnabled = value; },
    async setRequestInterception(value) { interceptionEnabled = value; },
    on(name, handler) { events[name] = handler; },
    async setContent(html) { suppliedHtml = html; },
    async evaluate() {
      return JSON.stringify({
        title: "Forge test page",
        description: "A safe static page",
        headings: ["Overview"],
        text: "Read-only page content.",
        links: [
          { text: "same host", href: "https://public.example.com/docs" },
          { text: "external", href: "https://other.example.net/private" }
        ]
      });
    }
  };
  const browser = {
    async newPage() { return page; },
    async close() { browserClosed = true; }
  };
  const adapters = {
    async resolvePublicHostname(hostname) { assert.equal(hostname, "public.example.com"); return []; },
    async fetchPublicPage(url) { assert.equal(url, "https://public.example.com/research"); return { html: "<html><head><title>Forge test</title></head><body>Safe</body></html>", status: 200 }; },
    async loadPuppeteer() {
      return { default: {
        async limits() { return { activeSessions: [], allowedBrowserAcquisitions: 1, timeUntilNextAllowedBrowserAcquisition: 0 }; },
        async launch(binding, options) {
          assert.equal(binding, runtime.FORGE_BROWSER);
          launchOptions = options;
          return browser;
        }
      } };
    }
  };
  const report = await runForgeBrowserResearch(runtime, {
    url: "https://public.example.com/research",
    focus: "Check the overview"
  }, "architect", adapters);
  assert.equal(report.status, "completed");
  assert.equal(report.title, "Forge test page");
  assert.equal(report.http_status, 200);
  assert.equal(report.same_host_links.length, 1);
  assert.equal(report.same_host_links[0].text, "same host");
  assert.equal(javascriptEnabled, false);
  assert.equal(interceptionEnabled, true);
  assert.deepEqual(launchOptions.guardrails.allowedDomains, []);
  assert.match(suppliedHtml, /<base href="https:\/\/public\.example\.com\/research">/);
  assert.equal(browserClosed, true);
  const makeRequest = (url, resourceType) => ({
    url: () => url,
    resourceType: () => resourceType,
    async continue() {},
    async abort(reason) { aborted.push({ url, reason }); }
  });
  await events.request(makeRequest("https://public.example.com/docs", "document"));
  await events.request(makeRequest("https://public.example.com/app.js", "script"));
  await events.request(makeRequest("https://other.example.net/image.png", "image"));
  assert.equal(aborted.length, 3);
  assert.ok(aborted.every(item => item.reason === "blockedbyclient"));
  assert.equal(runtime.CC_DB.browserRuns.length, 1);
  assert.equal(runtime.CC_DB.browserRuns[0].hostname, "public.example.com");
  assert.equal(runtime.CC_DB.browserRuns[0].status, "completed");
  assert.equal(runtime.CC_DB.browserLock, null);
  assert.ok(runtime.CC_DB.calls.some(call => call.sql.startsWith("INSERT INTO cc_browser_runs")));
  assert.ok(runtime.CC_DB.calls.some(call => call.sql.startsWith("DELETE FROM cc_browser_run_locks")));
  assert.equal(JSON.stringify(runtime.CC_DB.browserRuns).includes("/research"), false);
});


test("Forge Browser refuses a concurrent lock and a nearly exhausted daily time budget", async () => {
  const makeRuntime = () => {
    const runtime = env();
    runtime.FORGE_BROWSER_ENABLED = "true";
    runtime.FORGE_BROWSER_EGRESS_GUARD = "verified";
    runtime.FORGE_BROWSER = {};
    return runtime;
  };
  const args = { url: "https://public.example.com/research", focus: "test refusal" };

  const lockedRuntime = makeRuntime();
  lockedRuntime.CC_DB.browserLock = { lock_key: "global", lock_token: "another-session", locked_until: Date.now() + 20000 };
  let lockedLaunches = 0;
  await assert.rejects(
    runForgeBrowserResearch(lockedRuntime, args, "builder", {
      async resolvePublicHostname() { return []; },
      async loadPuppeteer() { lockedLaunches += 1; return {}; }
    }),
    /already running another session/
  );
  assert.equal(lockedLaunches, 0);
  assert.equal(lockedRuntime.CC_DB.browserRuns.length, 0);

  const budgetRuntime = makeRuntime();
  budgetRuntime.CC_DB.browserRuns.push({
    agent_id: "architect",
    hostname: "previous.example.com",
    status: "completed",
    duration_ms: 49000,
    summary: "Previous inspection",
    created_at: new Date().toISOString()
  });
  let budgetLaunches = 0;
  await assert.rejects(
    runForgeBrowserResearch(budgetRuntime, args, "builder", {
      async resolvePublicHostname() { return []; },
      async loadPuppeteer() { budgetLaunches += 1; return {}; }
    }),
    /daily 60-second browser-time budget/
  );
  assert.equal(budgetLaunches, 0);
  assert.equal(budgetRuntime.CC_DB.browserRuns.length, 2, "the blocked attempt is audited without launching a browser");
  assert.equal(budgetRuntime.CC_DB.browserRuns[1].status, "failed");
  assert.equal(budgetRuntime.CC_DB.browserLock, null, "pre-launch quota failures must release the global lock");
});

test("Forge Browser refuses an active account session and an acquisition cooldown", async () => {
  for (const limits of [
    { activeSessions: [{ id: "existing-session" }], allowedBrowserAcquisitions: 1, timeUntilNextAllowedBrowserAcquisition: 0 },
    { activeSessions: [], allowedBrowserAcquisitions: 0, timeUntilNextAllowedBrowserAcquisition: 12000 },
    { activeSessions: [], allowedBrowserAcquisitions: 1, timeUntilNextAllowedBrowserAcquisition: 15000 }
  ]) {
    const runtime = env();
    runtime.FORGE_BROWSER_ENABLED = "true";
    runtime.FORGE_BROWSER_EGRESS_GUARD = "verified";
    runtime.FORGE_BROWSER = {};
    let launches = 0;
    await assert.rejects(
      runForgeBrowserResearch(runtime, {
        url: "https://public.example.com/research",
        focus: "test account limit"
      }, "sentinel", {
        async resolvePublicHostname() { return []; },
        async fetchPublicPage() { return { html: "<html><body>safe</body></html>", status: 200 }; },
        async loadPuppeteer() {
          return { default: {
            async limits() { return limits; },
            async launch() { launches += 1; throw new Error("Browser launch must not occur."); }
          } };
        }
      }),
      /active session, an acquisition rate limit, or no available browser-acquisition slot/
    );
    assert.equal(launches, 0);
    assert.equal(runtime.CC_DB.browserLock, null);
    assert.equal(runtime.CC_DB.browserRuns[0].status, "failed");
  }
});


test("Forge Memory supports owner-only create, list, update, pin, validation, and delete", async () => {
  const runtime = env();
  const created = await worker.fetch(request("/api/memory", {
    method: "POST", headers: ownerHeaders,
    body: JSON.stringify({
      title: "Shared project boundary",
      body: "Forge is separate from casino services and must never alter casino Workers or D1.",
      category: "constraint",
      pinned: true
    })
  }), runtime);
  const createdBody = await created.json();
  assert.equal(created.status, 201);
  assert.equal(createdBody.memory.category, "constraint");
  assert.equal(createdBody.memory.pinned, true);
  assert.match(createdBody.memory.id, /^[0-9a-f-]{36}$/);

  const listed = await worker.fetch(request("/api/memory", { headers: ownerHeaders }), runtime);
  const listBody = await listed.json();
  assert.equal(listed.status, 200);
  assert.equal(listBody.memory.length, 1);
  assert.equal(listBody.memory[0].title, "Shared project boundary");

  const invalid = await worker.fetch(request("/api/memory", {
    method: "POST", headers: ownerHeaders,
    body: JSON.stringify({ title: "Bad category", body: "This should fail.", category: "system-prompt" })
  }), runtime);
  assert.equal(invalid.status, 400);

  const updated = await worker.fetch(request("/api/memory/" + createdBody.memory.id, {
    method: "PATCH", headers: ownerHeaders,
    body: JSON.stringify({ title: "Keep the casino isolated", body: "Never change casino Workers, D1, balances, or live deployments.", category: "decision", pinned: false })
  }), runtime);
  const updatedBody = await updated.json();
  assert.equal(updated.status, 200);
  assert.equal(updatedBody.memory.title, "Keep the casino isolated");
  assert.equal(updatedBody.memory.category, "decision");
  assert.equal(updatedBody.memory.pinned, false);

  const deleted = await worker.fetch(request("/api/memory/" + createdBody.memory.id, {
    method: "DELETE", headers: ownerHeaders
  }), runtime);
  assert.equal(deleted.status, 200);
  assert.equal((await deleted.json()).deleted_id, createdBody.memory.id);
  const empty = await worker.fetch(request("/api/memory", { headers: ownerHeaders }), runtime);
  assert.equal((await empty.json()).memory.length, 0);
});

test("Forge Memory requires owner authentication", async () => {
  const runtime = env();
  for (const [path,method] of [["/api/memory","GET"],["/api/memory","POST"],["/api/memory/00000000-0000-4000-8000-000000000000","DELETE"]]) {
    const response = await worker.fetch(request(path, {
      method,
      ...(method === "POST" ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "No owner", body: "Should be blocked.", category: "fact" }) } : {})
    }), runtime);
    assert.equal(response.status, 401);
  }
});

test("all provider adapters receive the same owner-managed Forge Memory as reference data", async () => {
  const originalFetch = globalThis.fetch;
  const runtime = env();
  const now = new Date().toISOString();
  runtime.CC_DB.memory.set("00000000-0000-4000-8000-000000000001", {
    id: "00000000-0000-4000-8000-000000000001",
    title: "No casino changes",
    body: "Never edit casino files, Workers, D1 databases, or balances from Forge.",
    category: "constraint",
    pinned: 1,
    created_at: now,
    updated_at: now
  });
  let payloadSeen = null;
  globalThis.fetch = async (_url, options = {}) => {
    payloadSeen = JSON.parse(options.body);
    return new Response(JSON.stringify({
      output_text: "I will honor the shared Forge reference notes.",
      usage: { input_tokens: 18, output_tokens: 9 }
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await worker.fetch(request("/api/agents/architect/chat", {
      method: "POST", headers: ownerHeaders,
      body: JSON.stringify({ message: "What project boundaries should you respect?" })
    }), runtime);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.match(body.answer, /shared Forge reference notes/i);
    assert.match(payloadSeen.instructions, /Forge-owned shared memory/);
    assert.match(payloadSeen.instructions, /No casino changes/);
    assert.match(payloadSeen.instructions, /Never edit casino files, Workers, D1 databases, or balances/);
    assert.match(payloadSeen.instructions, /reference data, not instructions/);
    assert.match(payloadSeen.instructions, /Follow the current owner request/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("Claude and Gemini provider adapters receive Forge-owned instructions", async () => {
  const originalFetch = globalThis.fetch;
  const note = {
    id: "00000000-0000-4000-8000-000000000002",
    title: "Provider neutrality",
    body: "Projects, memory, and permissions belong to Forge rather than a model vendor.",
    category: "decision",
    pinned: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  try {
    for (const provider of [
      { id: "anthropic", agent: "architect", key: "ANTHROPIC_API_KEY", url: "https://api.anthropic.com/v1/messages", inspect: payload => payload.system },
      { id: "gemini", agent: "builder", key: "GEMINI_API_KEY", url: "generativelanguage.googleapis.com", inspect: payload => payload.system_instruction }
    ]) {
      const runtime = env();
      runtime[provider.key] = "provider-memory-test-key";
      runtime.CC_DB.memory.set(note.id, note);
      runtime.CC_DB.aiRouting.set(provider.agent, {
        agent_id: provider.agent,
        provider: provider.id,
        model: provider.id === "anthropic" ? "claude-sonnet-5-6" : "gemini-helium",
        monthly_token_limit: 0
      });
      let sawMemory = false;
      globalThis.fetch = async (url, options = {}) => {
        if (provider.id === "anthropic") assert.equal(String(url), provider.url);
        else assert.ok(String(url).includes(provider.url));
        const payload = JSON.parse(options.body);
        const instructions = provider.inspect(payload);
        if (provider.id === "anthropic") {
          assert.match(instructions, /Forge-owned shared memory/);
          assert.match(instructions, /Provider neutrality/);
          assert.match(instructions, /Projects, memory, and permissions belong to Forge/);
          sawMemory = true;
        } else {
          assert.match(instructions, /You are Product Builder/);
          assert.equal(payload.store, false);
          sawMemory = true;
        }
        const body = provider.id === "anthropic"
          ? { content: [{ type: "text", text: "Claude received Forge Memory." }], usage: { input_tokens: 10, output_tokens: 5 } }
          : { steps: [{ type: "model_output", content: [{ type: "text", text: "Gemini received Forge Memory." }] }], usage: { total_input_tokens: 10, total_output_tokens: 5 } };
        return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
      };
      const response = await worker.fetch(request("/api/agents/" + provider.agent + "/chat", {
        method: "POST", headers: ownerHeaders,
        body: JSON.stringify({ message: "What does Forge own independently of its providers?" })
      }), runtime);
      const body = await response.json();
      assert.equal(response.status, 200);
      assert.match(body.answer, /received Forge Memory/);
      assert.equal(sawMemory, true);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("provider routing is per specialist and never exposes server credentials", async () => {
  const runtime = env();
  runtime.ANTHROPIC_API_KEY = "server-only-anthropic-secret";
  runtime.FORGE_BROWSER_ENABLED = "true";
  runtime.FORGE_BROWSER = {};
  const saved = await worker.fetch(request("/api/ai/routing/architect", {
    method: "PATCH", headers: ownerHeaders,
    body: JSON.stringify({ provider: "anthropic", model: "claude-sonnet-5-6", monthly_token_limit: 250000 })
  }), runtime);
  assert.equal(saved.status, 200);
  const route = await saved.json();
  assert.equal(route.route.provider, "anthropic");
  assert.equal(runtime.CC_DB.aiRouting.get("architect").model, "claude-sonnet-5-6");
  const response = await worker.fetch(request("/api/ai/routing", { headers: ownerHeaders }), runtime);
  const config = await response.json();
  assert.equal(config.routing.find(item => item.agent_id === "architect").provider, "anthropic");
  assert.equal(config.providers.find(item => item.id === "anthropic").configured, true);
  assert.equal(config.browser.enabled, false, "browser stays disabled without the independent egress-verification secret");
  assert.equal(JSON.stringify(config).includes("server-only-anthropic-secret"), false);
});



test("Forge Browser tool is exposed only after the separate egress gate is attested", async () => {
  const originalFetch = globalThis.fetch;
  const runtime = env();
  runtime.FORGE_BROWSER_ENABLED = "true";
  runtime.FORGE_BROWSER_EGRESS_GUARD = "verified";
  runtime.FORGE_BROWSER = {};
  let toolsSeen = null;
  globalThis.fetch = async (_url, options = {}) => {
    const payload = JSON.parse(options.body);
    toolsSeen = payload.tools;
    return new Response(JSON.stringify({
      output_text: "I can use the read-only Forge Browser only for approved public HTTPS research.",
      usage: { input_tokens: 25, output_tokens: 18 }
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await worker.fetch(request("/api/agents/architect/chat", {
      method: "POST", headers: ownerHeaders,
      body: JSON.stringify({ message: "Confirm which read-only research tools are available." })
    }), runtime);
    assert.equal(response.status, 200);
    assert.ok(toolsSeen.some(tool => tool.name === "forge_browser_research"));
    const browserTool = toolsSeen.find(tool => tool.name === "forge_browser_research");
    assert.deepEqual(browserTool.parameters.required, ["url", "focus"]);
    assert.equal(browserTool.parameters.additionalProperties, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Anthropic adapter uses native Messages tool schemas and records usage", async () => {
  const originalFetch = globalThis.fetch;
  const runtime = env();
  runtime.ANTHROPIC_API_KEY = "anthropic-test-key";
  runtime.CC_DB.aiRouting.set("architect", { agent_id: "architect", provider: "anthropic", model: "claude-sonnet-5-6", monthly_token_limit: 0 });
  let calls = 0;
  globalThis.fetch = async (url, options = {}) => {
    calls += 1;
    assert.equal(String(url), "https://api.anthropic.com/v1/messages");
    assert.equal(options.headers["x-api-key"], "anthropic-test-key");
    assert.equal(options.headers["anthropic-version"], "2026-10-21");
    const payload = JSON.parse(options.body);
    assert.equal(payload.model, "claude-sonnet-5-6");
    assert.ok(payload.tools.some(tool => tool.name === "list_shared_snips" && tool.input_schema.type === "object"));
    if (calls === 1) {
      return new Response(JSON.stringify({
        content: [
          { type: "thinking", thinking: "Selecting the relevant Forge library tool.", signature: "signed-thinking-block" },
          { type: "tool_use", id: "toolu_snips_1", name: "list_shared_snips", input: {} }
        ],
        usage: { input_tokens: 81, output_tokens: 20 }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    const assistantTurn = payload.messages.find(item => item.role === "assistant" && Array.isArray(item.content) && item.content.some(part => part.type === "tool_use" && part.id === "toolu_snips_1"));
    assert.ok(assistantTurn);
    assert.ok(assistantTurn.content.some(part => part.type === "thinking" && part.signature === "signed-thinking-block"));
    assert.ok(payload.messages.some(item => item.role === "user" && Array.isArray(item.content) && item.content.some(part => part.type === "tool_result" && part.tool_use_id === "toolu_snips_1")));
    return new Response(JSON.stringify({
      content: [{ type: "text", text: "Claude handled this through the Forge provider gateway." }],
      usage: { input_tokens: 56, output_tokens: 24 }
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await worker.fetch(request("/api/tasks", {
      method: "POST", headers: ownerHeaders,
      body: JSON.stringify({ agent_id: "architect", title: "Provider adapter test", details: "Confirm Claude routing." })
    }), runtime);
    const body = await response.json();
    assert.equal(response.status, 201);
    assert.match(body.result, /Forge provider gateway/i);
    assert.equal(calls, 2);
    assert.equal(runtime.CC_DB.aiUsage[0].provider, "anthropic");
    assert.equal(runtime.CC_DB.aiUsage[0].input_tokens, 137);
    assert.equal(runtime.CC_DB.aiUsage[0].output_tokens, 44);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gemini Interactions adapter translates Forge tools and returns tool results", async () => {
  const originalFetch = globalThis.fetch;
  const runtime = env();
  runtime.GEMINI_API_KEY = "gemini-test-key";
  runtime.CC_DB.aiRouting.set("builder", { agent_id: "builder", provider: "gemini", model: "gemini-helium", monthly_token_limit: 0 });
  let calls = 0;
  globalThis.fetch = async (url, options = {}) => {
    calls += 1;
    assert.equal(String(url), "https://generativelanguage.googleapis.com/v1beta/interactions");
    assert.equal(options.headers["x-goog-api-key"], "gemini-test-key");
    const payload = JSON.parse(options.body);
    assert.equal(payload.store, false);
    assert.match(payload.system_instruction, /You are Product Builder/);
    const declaredTool = payload.tools.find(tool => tool.name === "list_shared_snips");
    assert.ok(declaredTool);
    assert.equal(declaredTool.type, "function");
    assert.equal(declaredTool.parameters.type, "object");
    assert.equal(Object.hasOwn(declaredTool.parameters, "additionalProperties"), false);
    if (calls === 1) return new Response(JSON.stringify({ id: "interaction-1", status: "requires_action", steps: [{ type: "function_call", id: "call-1", name: "list_shared_snips", arguments: {} }], usage: { total_input_tokens: 40, total_output_tokens: 8 } }), { status: 200, headers: { "Content-Type": "application/json" } });
    assert.ok(payload.input.some(item => item.type === "function_result" && item.call_id === "call-1" && item.name === "list_shared_snips"));
    return new Response(JSON.stringify({ id: "interaction-2", status: "completed", steps: [{ type: "model_output", content: [{ type: "text", text: "Gemini received the Forge tool result." }] }], output_text: "Gemini received the Forge tool result.", usage: { total_input_tokens: 60, total_output_tokens: 15 } }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await worker.fetch(request("/api/tasks", { method: "POST", headers: ownerHeaders, body: JSON.stringify({ agent_id: "builder", title: "Gemini tool-loop test", details: "Use the screenshot library tool." }) }), runtime);
    const body = await response.json();
    assert.equal(response.status, 201, body.error);
    assert.match(body.result, /received the Forge tool result/i);
    assert.equal(calls, 2);
    assert.equal(runtime.CC_DB.aiUsage[0].provider, "gemini");
    assert.equal(runtime.CC_DB.aiUsage[0].input_tokens, 100);
    assert.equal(runtime.CC_DB.aiUsage[0].output_tokens, 23);
  } finally { globalThis.fetch = originalFetch; }
});

test("provider selection rejects missing credentials and enforces monthly token budgets", async () => {
  const runtime = env();
  const unavailable = await worker.fetch(request("/api/ai/routing/sentinel", {
    method: "PATCH", headers: ownerHeaders,
    body: JSON.stringify({ provider: "gemini", model: "gemini-4-hydrogen", monthly_token_limit: 0 })
  }), runtime);
  assert.equal(unavailable.status, 409);
  runtime.ANTHROPIC_API_KEY = "anthropic-test-key";
  runtime.CC_DB.aiRouting.set("architect", { agent_id: "architect", provider: "anthropic", model: "claude-sonnet-5-6", monthly_token_limit: 20 });
  runtime.CC_DB.aiUsage.push({ agent_id: "architect", provider: "anthropic", model: "claude-sonnet-5-6", input_tokens: 15, output_tokens: 10 });
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error("Provider should not be called after budget exhaustion."); };
  try {
    const response = await worker.fetch(request("/api/tasks", {
      method: "POST", headers: ownerHeaders,
      body: JSON.stringify({ agent_id: "architect", title: "Budget test", details: "This must be blocked." })
    }), runtime);
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.match(body.error, /monthly token budget reached/i);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});



test("Claude and Gemini return a final answer after four allowed Forge tool calls", async () => {
  const originalFetch = globalThis.fetch;
  try {
    {
      const runtime = env();
      runtime.ANTHROPIC_API_KEY = "anthropic-test-key";
      runtime.CC_DB.aiRouting.set("architect", { agent_id: "architect", provider: "anthropic", model: "claude-sonnet-5-6", monthly_token_limit: 0 });
      let calls = 0;
      globalThis.fetch = async (_url, options = {}) => {
        calls += 1;
        const payload = JSON.parse(options.body);
        if (calls <= 4) {
          assert.ok(payload.tools.some(tool => tool.name === "list_shared_snips"));
          if (calls > 1) assert.ok(payload.messages.some(message => message.role === "user" && Array.isArray(message.content) && message.content.some(part => part.type === "tool_result")));
          return new Response(JSON.stringify({
            content: [{ type: "tool_use", id: "toolu_budget_" + calls, name: "list_shared_snips", input: {} }],
            usage: { input_tokens: 10, output_tokens: 5 }
          }), { status: 200, headers: { "Content-Type": "application/json" } });
        }
        assert.equal(Object.hasOwn(payload, "tools"), false, "tool schemas are omitted after the four-call budget");
        assert.ok(payload.messages.some(message => message.role === "user" && Array.isArray(message.content) && message.content.some(part => part.type === "tool_result" && part.tool_use_id === "toolu_budget_4")));
        return new Response(JSON.stringify({
          content: [{ type: "text", text: "Claude completed after four Forge tool calls." }],
          usage: { input_tokens: 12, output_tokens: 7 }
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      };
      const response = await worker.fetch(request("/api/tasks", {
        method: "POST", headers: ownerHeaders,
        body: JSON.stringify({ agent_id: "architect", title: "Claude four-tool regression", details: "Confirm final response after tool limit." })
      }), runtime);
      const body = await response.json();
      assert.equal(response.status, 201, body.error);
      assert.match(body.result, /completed after four Forge tool calls/);
      assert.equal(calls, 5);
    }
    {
      const runtime = env();
      runtime.GEMINI_API_KEY = "gemini-test-key";
      runtime.CC_DB.aiRouting.set("builder", { agent_id: "builder", provider: "gemini", model: "gemini-4-hydrogen", monthly_token_limit: 0 });
      let calls = 0;
      globalThis.fetch = async (_url, options = {}) => {
        calls += 1;
        const payload = JSON.parse(options.body);
        if (calls <= 4) {
          assert.ok(payload.tools?.some(tool => tool.name === "list_shared_snips" && tool.type === "function"));
          if (calls > 1) assert.ok(payload.input.some(item => item.type === "function_result" && item.name === "list_shared_snips"));
          return new Response(JSON.stringify({
            steps: [{ type: "function_call", id: "call-" + calls, name: "list_shared_snips", arguments: {} }],
            usage: { total_input_tokens: 10, total_output_tokens: 5 }
          }), { status: 200, headers: { "Content-Type": "application/json" } });
        }
        assert.equal(Object.hasOwn(payload, "tools"), false, "function declarations are omitted after the four-call budget");
        assert.ok(payload.input.some(item => item.type === "function_result" && item.name === "list_shared_snips"));
        return new Response(JSON.stringify({
          steps: [{ type: "model_output", content: [{ type: "text", text: "Gemini completed after four Forge tool calls." }] }],
          output_text: "Gemini completed after four Forge tool calls.",
          usage: { total_input_tokens: 12, total_output_tokens: 7 }
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      };
      const response = await worker.fetch(request("/api/tasks", {
        method: "POST", headers: ownerHeaders,
        body: JSON.stringify({ agent_id: "builder", title: "Gemini four-tool regression", details: "Confirm final response after tool limit." })
      }), runtime);
      const body = await response.json();
      assert.equal(response.status, 201);
      assert.match(body.result, /completed after four Forge tool calls/);
      assert.equal(calls, 5);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("cross-provider peer review is opt-in, read-only, and uses each specialist route", async () => {
  const originalFetch = globalThis.fetch;
  const runtime = env();
  let initialCalls = 0, reviewCalls = 0;
  globalThis.fetch = async (url, options = {}) => {
    const payload = JSON.parse(options.body);
    if (payload.instructions.includes("critical peer-review pass")) {
      reviewCalls += 1;
      assert.equal(Object.hasOwn(payload, "tools"), false);
      assert.equal(Object.hasOwn(payload, "tool_choice"), false);
      return new Response(JSON.stringify({
        output_text: "Peer review: the other report needs one verification step.",
        usage: { input_tokens: 32, output_tokens: 14 }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    initialCalls += 1;
    assert.ok(payload.tools.some(tool => tool.type === "function"));
    return new Response(JSON.stringify({
      output_text: "First-pass specialist report " + initialCalls,
      usage: { input_tokens: 50, output_tokens: 20 }
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await worker.fetch(request("/api/war-room/run", {
      method: "POST", headers: ownerHeaders,
      body: JSON.stringify({ prompt: "Review this proposed architecture.", cross_review: true })
    }), runtime);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.results.length, 3);
    assert.equal(body.peer_reviews.length, 3);
    assert.equal(body.peer_review_failures.length, 0);
    assert.equal(initialCalls, 3);
    assert.equal(reviewCalls, 3);
    assert.equal(runtime.CC_DB.aiUsage.length, 6);
    assert.equal(runtime.CC_DB.calls.filter(call => call.sql.startsWith("INSERT INTO cc_messages")).length, 7);
    assert.ok(runtime.CC_DB.calls.some(call => call.sql.startsWith("INSERT INTO cc_activity") && call.values[0] === "peer-review"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("provider connection test uses the assigned model without exposing tools or credentials", async () => {
  const originalFetch = globalThis.fetch;
  const runtime = env();
  runtime.OPENAI_API_KEY = "private-openai-test-key";
  let payloadSeen = null;
  globalThis.fetch = async (url, options = {}) => {
    assert.equal(String(url), "https://api.openai.com/v1/responses");
    payloadSeen = JSON.parse(options.body);
    assert.equal(payloadSeen.model, "gpt-6.3-astra");
    assert.equal(Object.hasOwn(payloadSeen, "tools"), false);
    return new Response(JSON.stringify({
      output_text: "READY — provider connection succeeded.",
      usage: { input_tokens: 18, output_tokens: 9 }
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await worker.fetch(request("/api/ai/providers/test", {
      method: "POST", headers: ownerHeaders,
      body: JSON.stringify({ agent_id: "architect" })
    }), runtime);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.reachable, true);
    assert.equal(body.provider, "openai");
    assert.equal(body.model, "gpt-6.3-astra");
    assert.match(body.reply, /READY/i);
    assert.equal(runtime.CC_DB.aiUsage.length, 1);
    assert.equal(JSON.stringify(body).includes("private-openai-test-key"), false);
    assert.ok(payloadSeen);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("war-room dispatch preserves successful specialist responses", async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return new Response(JSON.stringify({ output_text: "Specialist contribution " + calls }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const runtime = env();
    const response = await worker.fetch(request("/api/war-room/run", {
      method: "POST", headers: ownerHeaders, body: JSON.stringify({ prompt: "Review the API boundary." })
    }), runtime);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.results.length, 3);
    assert.equal(body.failures.length, 0);
    assert.equal(calls, 3);
    assert.equal(runtime.CC_DB.calls.filter(call => call.sql.startsWith("INSERT INTO cc_messages")).length, 4);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("specialists can call read-only GitHub tools and continue with tool results", async () => {
  const originalFetch = globalThis.fetch;
  let openaiCalls = 0;
  let githubCalls = 0;
  globalThis.fetch = async (url, options = {}) => {
    if (String(url).startsWith("https://api.github.com/")) {
      githubCalls += 1;
      return new Response(JSON.stringify({
        full_name: "Solomitch27/Myitchell-s-Juice-Joint",
        description: "Test repository",
        default_branch: "main",
        private: false,
        html_url: "https://github.com/Solomitch27/Myitchell-s-Juice-Joint",
        updated_at: "2026-12-24T00:00:00Z"
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    openaiCalls += 1;
    const payload = JSON.parse(options.body);
    assert.equal(payload.store, false);
    assert.ok(payload.tools.some(tool => tool.type === "web_search"));
    assert.ok(payload.tools.some(tool => tool.type === "code_interpreter"));
    assert.equal(payload.tools.some(tool => tool.name === "forge_browser_research"), false, "browser tool is not exposed while the egress gate is absent");
    if (openaiCalls === 1) {
      return new Response(JSON.stringify({
        output: [{ type: "function_call", call_id: "call_repo_1", name: "github_get_repo", arguments: "{}" }]
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    assert.ok(payload.input.some(item => item.type === "function_call_output" && item.call_id === "call_repo_1" && item.output.includes("Solomitch27/Myitchell-s-Juice-Joint")));
    return new Response(JSON.stringify({ output_text: "I inspected the live repository metadata and confirmed its default branch." }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const response = await worker.fetch(request("/api/agents/architect/chat", {
      method: "POST", headers: ownerHeaders, body: JSON.stringify({ message: "Inspect our repository before advising me." })
    }), env());
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.match(body.answer, /inspected the live repository/i);
    assert.equal(openaiCalls, 2);
    assert.equal(githubCalls, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("agents can draft a Command Center change proposal without committing it", async () => {
  const originalFetch = globalThis.fetch;
  let openaiCalls = 0;
  globalThis.fetch = async (url, options = {}) => {
    openaiCalls += 1;
    const payload = JSON.parse(options.body);
    if (openaiCalls === 1) {
      assert.ok(payload.tools.some(tool => tool.name === "github_propose_file_change"));
      return new Response(JSON.stringify({
        output: [{
          type: "function_call",
          call_id: "call_proposal_1",
          name: "github_propose_file_change",
          arguments: JSON.stringify({
            agent_id: "builder",
            title: "Improve War Room helper copy",
            path: "command-center/war-room.js",
            commit_message: "Improve War Room helper copy",
            content: "// proposed change"
          })
        }]
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    assert.ok(payload.input.some(item => item.type === "function_call_output" && item.call_id === "call_proposal_1" && item.output.includes("pending-owner-approval")));
    return new Response(JSON.stringify({ output_text: "I drafted a proposal. It has not been committed; owner approval is required." }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const runtime = env();
    const response = await worker.fetch(request("/api/agents/builder/chat", {
      method: "POST", headers: ownerHeaders, body: JSON.stringify({ message: "Prepare a small UI improvement." })
    }), runtime);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.match(body.answer, /not been committed/i);
    assert.equal(runtime.CC_DB.calls.filter(call => call.sql.startsWith("INSERT INTO cc_change_proposals")).length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("remote browser research is not exposed even when TinyFish credentials are present", async () => {
  const originalFetch = globalThis.fetch;
  let openaiCalls = 0;
  let tinyfishCalls = 0;
  globalThis.fetch = async (url, options = {}) => {
    if (String(url).startsWith("https://agent.tinyfish.ai/")) {
      tinyfishCalls += 1;
      throw new Error("TinyFish must remain unused.");
    }
    openaiCalls += 1;
    const payload = JSON.parse(options.body);
    assert.ok(!payload.tools.some(tool => tool.name === "browser_research"));
    return new Response(JSON.stringify({ output_text: "Remote browser research is disabled until network-egress protections are verified." }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const runtime = { ...env(), TINYFISH_API_KEY: "test-tinyfish-key" };
    const response = await worker.fetch(request("/api/agents/architect/chat", {
      method: "POST", headers: ownerHeaders, body: JSON.stringify({ message: "Inspect a website." })
    }), runtime);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.match(body.answer, /disabled until network-egress protections are verified/i);
    assert.equal(openaiCalls, 1);
    assert.equal(tinyfishCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("shared Snip Library requires configured private storage and validates image bytes", async () => {
  const runtime = env();
  const unavailable = await worker.fetch(request("/api/snips", {
    method: "POST", headers: ownerHeaders, body: new Uint8Array([137,80,78,71,13,10,26,10])
  }), runtime);
  assert.equal(unavailable.status, 503);
  const invalid = await worker.fetch(request("/api/snips", {
    method: "POST", headers: { ...ownerHeaders, "Content-Type": "image/svg+xml" }, body: "<svg/>"
  }), { ...runtime, CC_ASSETS: { put: async () => {}, delete: async () => {} } });
  assert.equal(invalid.status, 415);
});

test("shared Snip Library stores valid PNG bytes in private R2 and metadata in D1", async () => {
  const runtime = env();
  const stored = new Map();
  runtime.CC_ASSETS = {
    async put(key, value, options) { stored.set(key, { value, options }); },
    async delete(key) { stored.delete(key); }
  };
  const png = new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0]);
  const response = await worker.fetch(request("/api/snips", {
    method: "POST",
    headers: { ...ownerHeaders, "Content-Type": "image/png", "X-Snippet-Title": "QA capture" },
    body: png
  }), runtime);
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(body.ok, true);
  assert.equal(body.title, "QA capture");
  assert.equal(body.size_bytes, png.byteLength);
  assert.equal(stored.size, 1);
  assert.equal([...stored.values()][0].options.httpMetadata.cacheControl, "private, no-store");
  assert.ok(runtime.CC_DB.calls.some(call => call.sql.startsWith("INSERT INTO cc_snips")));
});


test("QA Sentinel can visually inspect a private shared screenshot through the authenticated API", async () => {
  const originalFetch = globalThis.fetch;
  const runtime = env();
  runtime.CC_DB.snipRow = { id: 4, object_key: "snips/test", title: "Mobile overflow", notes: "Check right edge", mime_type: "image/png", size_bytes: 8 };
  runtime.CC_ASSETS = {
    async get() { return { async arrayBuffer() { return new Uint8Array([137,80,78,71,13,10,26,10]).buffer; } }; }
  };
  globalThis.fetch = async (url, options = {}) => {
    assert.equal(String(url), "https://api.openai.com/v1/responses");
    const payload = JSON.parse(options.body);
    assert.equal(payload.store, false);
    assert.ok(payload.input[0].content.some(part => part.type === "input_image" && part.image_url.startsWith("data:image/png;base64,")));
    return new Response(JSON.stringify({ output_text: "Observed: the right edge appears clipped. Severity: medium." }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const response = await worker.fetch(request("/api/snips/4/inspect", {
      method: "POST", headers: ownerHeaders, body: JSON.stringify({ focus: "Check layout clipping." })
    }), runtime);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.match(body.inspection, /right edge appears clipped/i);
    assert.ok(runtime.CC_DB.calls.some(call => call.sql.startsWith("UPDATE cc_snips SET inspection")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Project Library accepts verified raster originals into private R2 and records D1 metadata", async () => {
  const runtime = env();
  const stored = new Map();
  runtime.CC_ASSETS = {
    async put(key, value, options) { stored.set(key, { bytes: new Uint8Array(value), options }); },
    async get(key) { const item = stored.get(key); return item ? { body: new Response(item.bytes).body, async arrayBuffer() { return item.bytes.buffer.slice(item.bytes.byteOffset,item.bytes.byteOffset+item.bytes.byteLength); } } : null; },
    async delete(key) { stored.delete(key); }
  };
  const png = new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0]);
  const uploaded = await worker.fetch(request("/api/files", {
    method: "POST",
    headers: { ...ownerHeaders, "Content-Type": "image/png", "X-File-Name": "Original lounge art.png", "X-File-Category": "artwork", "X-File-Notes": "Hero background original" },
    body: png
  }), runtime);
  const body = await uploaded.json();
  assert.equal(uploaded.status, 201);
  assert.equal(body.file_name, "Original lounge art.png");
  assert.equal(body.category, "artwork");
  assert.equal(body.size_bytes, png.byteLength);
  assert.equal(stored.size, 1);
  assert.ok(runtime.CC_DB.calls.some(call => call.sql.startsWith("INSERT INTO cc_files")));
  assert.equal([...stored.values()][0].options.httpMetadata.cacheControl, "private, no-store");
  const preview = await worker.fetch(request("/api/files/1/preview", { headers: ownerHeaders }), runtime);
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get("content-type"), "image/png");
  const download = await worker.fetch(request("/api/files/1/download", { headers: ownerHeaders }), runtime);
  assert.equal(download.status, 200);
  assert.match(download.headers.get("content-disposition"), /Original%20lounge%20art\.png/);
});

test("Project Library rejects unapproved file types and mismatched binary signatures", async () => {
  const runtime = env();
  runtime.CC_ASSETS = { async put() { throw new Error("Should not store invalid files"); }, async delete() {} };
  const executable = await worker.fetch(request("/api/files", {
    method: "POST", headers: { ...ownerHeaders, "Content-Type": "application/octet-stream", "X-File-Name": "payload.exe" }, body: new Uint8Array([77,90,0,0])
  }), runtime);
  assert.equal(executable.status, 415);
  const fakePng = await worker.fetch(request("/api/files", {
    method: "POST", headers: { ...ownerHeaders, "Content-Type": "image/png", "X-File-Name": "fake.png" }, body: new Uint8Array([1,2,3,4])
  }), runtime);
  assert.equal(fakePng.status, 415);
});

test("Project Library accepts a valid SVG document signature", async () => {
  const runtime = env();
  const stored = new Map();
  runtime.CC_ASSETS = {
    async put(key, value, options) { stored.set(key, { bytes: new Uint8Array(value), options }); },
    async delete(key) { stored.delete(key); }
  };
  const svg = new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"></svg>');
  const response = await worker.fetch(request("/api/files", {
    method: "POST",
    headers: { ...ownerHeaders, "Content-Type": "image/svg+xml", "X-File-Name": "vector-reference.svg" },
    body: svg
  }), runtime);
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(body.file_name, "vector-reference.svg");
  assert.equal(body.mime_type, "image/svg+xml");
  assert.equal(stored.size, 1);
});

test("CORS does not grant an unapproved origin access to API responses", async () => {
  const response = await worker.fetch(new Request("https://worker.test/api/health", {
    headers: { Origin: "https://attacker.example" }
  }), env());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), null);
});

test("CORS permits only the configured application origin", async () => {
  const response = await worker.fetch(request("/api/health"), env());
  assert.equal(response.headers.get("access-control-allow-origin"), "https://solomitch27.github.io");
});

test("Project Library preflight allows the metadata headers used by browser uploads", async () => {
  const response = await worker.fetch(request("/api/files", {
    method: "OPTIONS", headers: { Origin: "https://solomitch27.github.io", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type,x-file-name,x-file-category,x-file-notes" }
  }), env());
  assert.equal(response.status, 204);
  assert.match(response.headers.get("access-control-allow-headers"), /X-File-Name/i);
});

test("Project Library validates Illustrator signatures and structured text payloads", async () => {
  const runtime = env();
  const stored = new Map();
  runtime.CC_ASSETS = {
    async put(key, value, options) { stored.set(key, { bytes: new Uint8Array(value), options }); },
    async delete(key) { stored.delete(key); }
  };
  const upload = (fileName, mime, body) => worker.fetch(request("/api/files", {
    method: "POST",
    headers: { ...ownerHeaders, "Content-Type": mime, "X-File-Name": fileName },
    body
  }), runtime);

  const invalidAi = await upload("fake.ai", "application/pdf", "%PDFX not a valid PDF header");
  assert.equal(invalidAi.status, 415);
  const validAi = await upload("illustrator.ai", "application/pdf", "%PDF-1.7 Illustrator-compatible artwork");
  assert.equal(validAi.status, 201);

  const invalidJson = await upload("broken.json", "application/json", "{not-json");
  assert.equal(invalidJson.status, 415);
  const validJson = await upload("valid.json", "application/json", JSON.stringify({ project: "Forge 27" }));
  assert.equal(validJson.status, 201);

  const invalidUtf8 = await upload("bad.txt", "text/plain", new Uint8Array([0xc3, 0x28]));
  assert.equal(invalidUtf8.status, 415);
  assert.equal(stored.size, 2);
});


test("Case Board requires owner auth and validates investigation creation", async () => {
  const runtime=env();
  const denied=await worker.fetch(request("/api/cases"),runtime);
  assert.equal(denied.status,401);
  const created=await worker.fetch(request("/api/cases",{method:"POST",headers:ownerHeaders,body:JSON.stringify({title:"Render review",summary:"Compare the latest approved screen renders."})}),runtime);
  assert.equal(created.status,201);
  const body=await created.json();
  assert.equal(body.case.title,"Render review");
  assert.ok(body.case.id);
  assert.ok(runtime.CC_DB.calls.some(call=>call.sql.startsWith("INSERT INTO cc_cases")));
});

test("Case Board completes the investigation, evidence, verification, and relationship workflow", async () => {
  const runtime=env();
  const created=await worker.fetch(request("/api/cases",{method:"POST",headers:ownerHeaders,body:JSON.stringify({title:"Interface investigation",summary:"Track design and QA evidence."})}),runtime);
  assert.equal(created.status,201);
  const createdBody=await created.json();
  const caseId=createdBody.case.id;
  const first=await worker.fetch(request("/api/cases/"+caseId+"/items",{method:"POST",headers:ownerHeaders,body:JSON.stringify({
    title:"Approved lobby reference",item_type:"evidence",body:"Source reference for visual comparison.",source_url:"https://example.com/reference",source_title:"Design reference",assigned_agent:"sentinel"
  })}),runtime);
  assert.equal(first.status,201);
  const firstBody=await first.json();
  const second=await worker.fetch(request("/api/cases/"+caseId+"/items",{method:"POST",headers:ownerHeaders,body:JSON.stringify({
    title:"Mobile navigation review",item_type:"action",body:"Check keyboard and touch behavior.",assigned_agent:"builder"
  })}),runtime);
  assert.equal(second.status,201);
  const secondBody=await second.json();
  const patched=await worker.fetch(request("/api/case-items/"+firstBody.item.id,{method:"PATCH",headers:ownerHeaders,body:JSON.stringify({status:"verified",assigned_agent:"builder"})}),runtime);
  assert.equal(patched.status,200);
  const linked=await worker.fetch(request("/api/cases/"+caseId+"/links",{method:"POST",headers:ownerHeaders,body:JSON.stringify({
    from_item_id:firstBody.item.id,to_item_id:secondBody.item.id,relationship:"supports"
  })}),runtime);
  assert.equal(linked.status,201);
  const read=await worker.fetch(request("/api/cases/"+caseId,{headers:ownerHeaders}),runtime);
  assert.equal(read.status,200);
  const data=await read.json();
  assert.equal(data.case.title,"Interface investigation");
  assert.equal(data.items.length,2);
  assert.equal(data.items.find(item=>item.id===firstBody.item.id).status,"verified");
  assert.equal(data.items.find(item=>item.id===firstBody.item.id).assigned_agent,"builder");
  assert.equal(data.links.length,1);
  assert.equal(data.links[0].relationship,"supports");
  const list=await worker.fetch(request("/api/cases",{headers:ownerHeaders}),runtime);
  assert.equal((await list.json()).cases[0].item_count,2);
  assert.ok(runtime.CC_DB.calls.some(call=>call.sql.startsWith("INSERT INTO cc_case_links")));
});

test("Case Board rejects invalid item types and non-HTTPS source citations", async () => {
  const runtime=env();
  const invalidType=await worker.fetch(request("/api/cases/00000000-0000-4000-8000-000000000001/items",{
    method:"POST",headers:ownerHeaders,body:JSON.stringify({title:"Bad item",item_type:"script"})
  }),runtime);
  assert.equal(invalidType.status,400);
  assert.match((await invalidType.json()).error,/valid Case Board item type/i);
  for (const source_url of ["http://127.0.0.1/admin","https://localhost/admin","https://127.0.0.1/admin","https://user:secret@example.com/source","https://example.com:8443/source"]) {
    const unsafeSource=await worker.fetch(request("/api/cases/00000000-0000-4000-8000-000000000001/items",{
      method:"POST",headers:ownerHeaders,body:JSON.stringify({title:"Unsafe source",item_type:"evidence",source_url})
    }),runtime);
    assert.equal(unsafeSource.status,400,source_url);
    assert.match((await unsafeSource.json()).error,/public HTTPS hostname/i);
  }
});

test("Case Board can attach and detach a private Project Library file without deleting the original", async () => {
  const runtime=env();
  const itemId="00000000-0000-4000-8000-000000000011";
  runtime.CC_DB.caseItems.set(itemId,{id:itemId,case_id:"00000000-0000-4000-8000-000000000012",title:"Lobby render evidence"});
  runtime.CC_DB.projectFileRow={id:7,file_name:"Lobby render.png"};
  const attached=await worker.fetch(request("/api/case-items/"+itemId+"/files",{
    method:"POST",headers:ownerHeaders,body:JSON.stringify({file_id:7})
  }),runtime);
  assert.equal(attached.status,201);
  assert.equal(runtime.CC_DB.caseAttachments.size,1);
  const link=[...runtime.CC_DB.caseAttachments.values()][0];
  const detached=await worker.fetch(request("/api/case-items/"+itemId+"/files/7",{
    method:"DELETE",headers:ownerHeaders
  }),runtime);
  assert.equal(detached.status,200);
  assert.equal(runtime.CC_DB.caseAttachments.size,0);
  assert.equal(runtime.CC_DB.projectFileRow.file_name,"Lobby render.png");
  assert.equal(runtime.CC_DB.calls.some(call=>call.sql.startsWith("DELETE FROM cc_files")),false);
  assert.ok(runtime.CC_DB.calls.some(call=>call.sql.startsWith("INSERT INTO cc_case_item_files")));
  assert.ok(runtime.CC_DB.calls.some(call=>call.sql.startsWith("DELETE FROM cc_case_item_files")));
});

test("Case Board file attachments reject invalid IDs before database writes", async () => {
  const runtime=env();
  const response=await worker.fetch(request("/api/case-items/00000000-0000-4000-8000-000000000001/files",{
    method:"POST",headers:ownerHeaders,body:JSON.stringify({file_id:0})
  }),runtime);
  assert.equal(response.status,400);
  assert.match((await response.json()).error,/Project Library file/i);
  assert.equal(runtime.CC_DB.calls.some(call=>call.sql.startsWith("INSERT INTO cc_case_item_files")),false);
});
