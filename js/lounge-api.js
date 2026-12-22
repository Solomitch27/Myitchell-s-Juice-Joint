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
      headers: { "content-type": "application/json", ...( (()=>{try{const t=JSON.parse(localStorage.getItem("jj_account_session")||"null")?.token;return t?{authorization:"Bearer "+t}:{ };}catch{return {};}})() ), ...(options.headers || {}) },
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
    accountRegister: (gamerTag,pin) => request("/account/register",{method:"POST",body:{gamerTag,pin}}),
    accountLogin: (gamerTag,pin) => request("/account/login",{method:"POST",body:{gamerTag,pin}}),
    accountLogout: () => request("/account/logout",{method:"POST",body:{}}),
    changePin: (currentPin,newPin) => request("/account/pin/change",{method:"POST",body:{currentPin,newPin}}),
    session: () => request("/session"),
    fairRound: () => request("/round",{method:"POST",body:{}}),
    wallet: () => request("/wallet"),
    walletHistory: () => request("/wallet/history"),
    vaultTransfer: (direction,amount,idempotencyKey) => request("/vault/transfer",{method:"POST",body:{direction,amount,idempotencyKey}}),
    events: () => request("/events"),
    streamAccess: () => request("/stream/access"),
    createCodeDrop: (amount,maxClaims,expiresMinutes,revealCode=false) => request("/events/code",{method:"POST",body:{amount,maxClaims,expiresMinutes,revealCode}}),
    claimStreamCode: code => request("/events/code/claim",{method:"POST",body:{code}}),
    createRainDrop: (amount,windowSeconds=60,maxClaims=1000) => request("/events/rain",{method:"POST",body:{amount,windowSeconds,maxClaims}}),
    claimRainDrop: () => request("/events/rain/claim",{method:"POST",body:{}}),
    createBounty: (title,gameId,targetMultiplier,reward,durationMinutes=1440) => request("/events/bounty",{method:"POST",body:{title,gameId,targetMultiplier,reward,durationMinutes}}),
    awardBounty: (id,gamerTag) => request("/events/bounty/award",{method:"POST",body:{id,gamerTag}}),
    drawRaffle: (raffleId,prize,idempotencyKey) => request("/events/raffle/draw",{method:"POST",body:{raffleId,prize,idempotencyKey}}),
    rewards: () => request("/rewards"),
    presence: () => request("/presence", { method: "POST", body: {} }),
    saveProfile: displayName => request("/profile", { method: "POST", body: { displayName } }),
    players: query => request("/players?q=" + encodeURIComponent(query)),
    tip: (to, amount, idempotencyKey) => request("/tip", { method: "POST", body: { to, amount, idempotencyKey } }),
    rain: (amount, recipients, idempotencyKey) => request("/rain", { method: "POST", body: { amount, recipients, idempotencyKey } }),
    chat: () => request("/chat"),
    chatPresence: () => request("/presence"),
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
