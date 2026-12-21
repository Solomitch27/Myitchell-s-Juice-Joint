/* MIDNIGHT LOUNGE API BRIDGE
   Cloudflare Worker + Access. Configure window.JJ_API_BASE before this file
   (for example in a small js/lounge-config.js file). No credentials are stored here.
*/
(() => {
  "use strict";
  const base = String(window.JJ_API_BASE || "").trim().replace(/\/$/, "");
  async function request(path, options = {}) {
    if (!base) throw new Error("BACKEND_NOT_CONFIGURED");
    const response = await fetch(base + "/api" + path, {
      method: options.method || "GET",
      credentials: "include",
      headers: { "content-type": "application/json", ...(options.headers || {}) },
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store"
    });
    let data = {};
    try { data = await response.json(); } catch {}
    if (!response.ok) throw new Error(data.error || "API_" + response.status);
    return data;
  }
  window.JJ_API = Object.freeze({
    configured: !!base,
    session: () => request("/session"),
    wallet: () => request("/wallet"),
    rewards: () => request("/rewards"),
    presence: () => request("/presence", { method: "POST", body: {} }),
    saveProfile: displayName => request("/profile", { method: "POST", body: { displayName } }),
    players: query => request("/players?q=" + encodeURIComponent(query)),
    tip: (to, amount) => request("/tip", { method: "POST", body: { to, amount } }),
    rain: (amount, recipients) => request("/rain", { method: "POST", body: { amount, recipients } }),
    chat: () => request("/chat"),
    sendChat: message => request("/chat", { method: "POST", body: { message } }),
    hits: () => request("/hits"),
    raffles: () => request("/raffle"),
    bounties: () => request("/bounties"),
    bonusCodes: () => request("/bonus-codes"),
    redeemBonus: code => request("/bonus/redeem", { method: "POST", body: { code } }),
    rotateSeed: () => request("/seed/rotate", { method: "POST", body: {} }),
    setClientSeed: clientSeed => request("/client-seed", { method: "POST", body: { clientSeed } })
  });
})();
