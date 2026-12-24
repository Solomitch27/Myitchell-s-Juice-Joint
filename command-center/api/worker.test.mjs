import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

class MockStatement {
  constructor(db, sql) { this.db = db; this.sql = sql; this.values = []; }
  bind(...values) { this.values = values; return this; }
  async first() {
    if (this.sql.includes("SELECT hits, reset_at FROM cc_rate_limits")) return this.db.limits.get(this.values[0]) || null;
    return null;
  }
  async all() { return { results: [] }; }
  async run() {
    this.db.calls.push({ sql: this.sql, values: this.values });
    if (this.sql.startsWith("INSERT INTO cc_rate_limits")) this.db.limits.set(this.values[0], { hits: 1, reset_at: this.values[1] });
    if (this.sql.startsWith("UPDATE cc_rate_limits")) {
      const row = this.db.limits.get(this.values[0]);
      if (row) row.hits += 1;
    }
    return { meta: { last_row_id: ++this.db.lastId, changes: 1 } };
  }
}
class MockD1 {
  constructor() { this.calls = []; this.limits = new Map(); this.lastId = 0; }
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
  assert.deepEqual(body, { ok: true, openaiConfigured: true, databaseConfigured: true, ownerAuthConfigured: true });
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
