"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { pathToFileURL } = require("node:url");

const source = readFileSync("backend/worker.js", "utf8");
let worker;
test.before(async () => {
  const url = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
  worker = (await import(url)).default;
});

class FairSessionDB {
  constructor(withSession = true, synchronizeRotations = false) {
    this.synchronizeRotations = synchronizeRotations;
    this.rotationArrivals = 0;
    this.rotationGate = new Promise(resolve => { this.releaseRotationGate = resolve; });
    this.session = withSession ? {
      id: 7, player_id: "player_test", server_seed: "server-seed",
      server_hash: "server-hash", client_seed: "client-seed",
      nonce: 0, active: 1, created_at: 1
    } : null;
  }
  prepare(sql) {
    let args = [];
    return {
      bind(...values) { args = values; return this; },
      async first() {
        if (sql.includes("FROM account_sessions s JOIN players p")) {
          return { player_id: "player_test", display_name: "Tester", vip_tier: "member" };
        }
        if (sql.includes("FROM fair_sessions WHERE player_id=? AND active=1")) {
          return this.db.session?.active === 1 ? { ...this.db.session } : null;
        }
        throw new Error("Unexpected first query: " + sql);
      },
      async run() {
        if (sql.startsWith("UPDATE account_sessions SET last_used=") ||
            sql.startsWith("INSERT OR IGNORE INTO players")) {
          return { meta: { changes: 1 } };
        }
        if (sql.includes("UPDATE fair_sessions SET nonce=nonce+1")) {
          const [id, nonce] = args;
          const changed = this.db.session && this.db.session.id === id &&
            this.db.session.nonce === nonce && this.db.session.active === 1;
          if (changed) this.db.session.nonce++;
          return { meta: { changes: changed ? 1 : 0 } };
        }
        if (sql.includes("UPDATE fair_sessions SET active=0,revealed_seed=")) {
          if (this.db.synchronizeRotations) {
            this.db.rotationArrivals++;
            if (this.db.rotationArrivals === 2) this.db.releaseRotationGate();
            await this.db.rotationGate;
          }
          const [seed, id] = args;
          const changed = this.db.session && this.db.session.id === id &&
            this.db.session.active === 1;
          if (changed) { this.db.session.active = 0; this.db.session.revealed_seed = seed; }
          return { meta: { changes: changed ? 1 : 0 } };
        }
        if (sql.includes("INSERT INTO fair_sessions")) {
          const [player, seed, hash, client, created] = args;
          if (this.db.session?.active === 1) throw new Error("UNIQUE constraint failed: fair_sessions.player_id");
          this.db.session = { id: 8, player_id: player, server_seed: seed,
            server_hash: hash, client_seed: client, nonce: 0, active: 1, created_at: created };
          return { meta: { changes: 1 } };
        }
        throw new Error("Unexpected run query: " + sql);
      },
      db: this
    };
  }
}

async function request(db, path, method = "POST") {
  return worker.fetch(new Request("https://example.test/api" + path, {
    method, headers: { authorization: "Bearer " + "a".repeat(64) }
  }), { DB: db });
}

test("concurrent fairness rounds consume a nonce at most once", async () => {
  const db = new FairSessionDB();
  const responses = await Promise.all([request(db, "/round"), request(db, "/round")]);
  const statuses = responses.map(r => r.status).sort();
  assert.deepEqual(statuses, [200, 409]);
  const success = responses.find(r => r.status === 200);
  assert.equal((await success.json()).nonce, 0);
  assert.equal(db.session.nonce, 1);
});

test("concurrent seed rotations cannot leave multiple active sessions", async () => {
  const db = new FairSessionDB(true, true);
  const responses = await Promise.all([request(db, "/seed/rotate"), request(db, "/seed/rotate")]);
  const statuses = responses.map(r => r.status).sort();
  assert.deepEqual(statuses, [200, 409]);
  assert.equal(db.session.active, 1);
  assert.equal(db.session.nonce, 0);
});

test("concurrent first-session creation recovers the unique-index race", async () => {
  const db = new FairSessionDB(false);
  const responses = await Promise.all([
    request(db, "/session", "GET"),
    request(db, "/session", "GET")
  ]);
  assert.deepEqual(responses.map(r => r.status), [200, 200]);
  const sessions = await Promise.all(responses.map(r => r.json()));
  assert.equal(sessions[0].serverSeedHash, sessions[1].serverSeedHash);
  assert.equal(db.session.active, 1);
});
