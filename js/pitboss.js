/* PITBOSS 27 — SERVER SESSION TRANSPARENCY
   Adds a real authenticated server-seed panel to the existing local session page.
   Does not claim that client-rendered slot outcomes are server-verified.
*/
(() => {
 "use strict";
 const $ = s => document.querySelector(s);
 const hash = async value => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,"0")).join("");
 };
 function panelMarkup() {
  return '<section class="jj-feature-panel jj-fairness-panel" id="jj-server-fairness"><div class="jj-section-heading"><div><span>CONNECTED SERVER SESSION</span><h2>SERVER SEED COMMITMENT CHECK</h2></div><span class="jj-fairness-state" id="jj-fairness-state">CHECKING CONNECTION…</span></div><p class="jj-muted" id="jj-fairness-note">Loading authenticated server session.</p><div class="jj-fairness-grid"><div><small>SERVER SEED HASH</small><code id="jj-server-hash">—</code></div><div><small>CLIENT SEED</small><code id="jj-client-seed">—</code></div><div><small>NEXT NONCE</small><strong id="jj-server-nonce">—</strong></div></div><div class="jj-fairness-controls"><label for="jj-client-seed-input">YOUR CLIENT SEED</label><input id="jj-client-seed-input" maxlength="128" autocomplete="off" placeholder="Enter a client seed"><button type="button" id="jj-save-client-seed">SAVE CLIENT SEED</button><button type="button" id="jj-test-fair-proof">GENERATE TEST PROOF</button><button type="button" id="jj-rotate-server-seed">ROTATE SERVER SEED</button></div><div class="jj-fairness-reveal" id="jj-fairness-proof" hidden><small>SERVER HMAC TEST VECTOR · NOT A GAME ROUND</small><code id="jj-fairness-proof-digest"></code><p id="jj-fairness-proof-note" role="status"></p></div><div class="jj-fairness-reveal" id="jj-fairness-reveal" hidden><small>PREVIOUS SERVER SEED REVEALED AFTER ROTATION</small><code id="jj-revealed-seed"></code><p id="jj-reveal-verification" role="status"></p></div></section>';
 }
 async function load() {
  const panel = $("#jj-server-fairness");
  if (!panel) return;
  const state = $("#jj-fairness-state"), note = $("#jj-fairness-note");
  if (!window.JJ_API?.configured) {
   state.textContent = "BACKEND NOT CONFIGURED";
   note.textContent = "Set window.JJ_API_BASE to your deployed Worker URL and sign in through Cloudflare Access. The local session ledger below remains browser-only.";
   return;
  }
  try {
   const session = await window.JJ_API.session();
   $("#jj-server-hash").textContent = session.serverSeedHash || "—";
   $("#jj-client-seed").textContent = session.clientSeed || "—";
   $("#jj-client-seed-input").value = session.clientSeed || "";
   $("#jj-server-nonce").textContent = String(session.nonce ?? "—");
   state.textContent = "SERVER SESSION CONNECTED";
   note.textContent = "Hash commitment and nonce are supplied by the authenticated Worker. A seed commitment alone does not make client-controlled game outcomes or payouts trustworthy.";
  } catch (error) {
   state.textContent = "CONNECTION UNAVAILABLE";
   note.textContent = "Could not load server session: " + (error.message || "request failed") + ". Check Worker deployment, Access login and API URL.";
  }
 }
 async function action(kind) {
  const state = $("#jj-fairness-state"), note = $("#jj-fairness-note");
  const save = $("#jj-save-client-seed"), proof = $("#jj-test-fair-proof"), rotate = $("#jj-rotate-server-seed");
  if (!window.JJ_API?.configured) { state.textContent = "BACKEND NOT CONFIGURED"; note.textContent = "Configure the Cloudflare Worker URL and Access login first."; return; }
  save.disabled = true; proof.disabled = true; rotate.disabled = true;
  try {
   if (kind === "proof") {
    const result = await window.JJ_API.fairRound();
    $("#jj-fairness-proof").hidden = false;
    $("#jj-fairness-proof-digest").textContent = result.result || "No digest returned.";
    $("#jj-fairness-proof-note").textContent = "Server HMAC generated for client seed + nonce " + result.nonce + ". The server nonce advanced; this proof is not connected to a playable game outcome or payout.";
    note.textContent = "Standalone server proof generated. Game settlement remains separate.";
   } else if (kind === "save") {
    const seed = $("#jj-client-seed-input").value.trim();
    if (!seed || seed.length > 128) throw new Error("Client seed must contain 1–128 characters.");
    await window.JJ_API.setClientSeed(seed);
    note.textContent = "Client seed updated on the server.";
   } else {
    const result = await window.JJ_API.rotateSeed();
    const revealed = result.revealedPreviousSeed || "", expected = result.previousHash || "";
    $("#jj-fairness-reveal").hidden = false;
    $("#jj-revealed-seed").textContent = revealed || "No previous seed returned.";
    if (revealed && expected) {
     const actual = await hash(revealed);
     $("#jj-reveal-verification").textContent = actual === expected ? "VERIFIED: revealed seed matches the prior commitment." : "WARNING: revealed seed does not match the prior commitment.";
    } else $("#jj-reveal-verification").textContent = "Previous seed or commitment was not returned.";
    note.textContent = "Server seed rotated. The previous seed is revealed above.";
   }
   await load();
  } catch (error) {
   state.textContent = "ACTION FAILED";
   note.textContent = error.message || "Server action failed.";
  } finally { save.disabled = false; proof.disabled = false; rotate.disabled = false; }
 }
 function mount() {
  const session = $(".jj-pitboss-session");
  if (!session || $("#jj-server-fairness")) return;
  session.insertAdjacentHTML("beforebegin", panelMarkup());
  $("#jj-save-client-seed").addEventListener("click", () => action("save"));
  $("#jj-test-fair-proof").addEventListener("click", () => action("proof"));
  $("#jj-rotate-server-seed").addEventListener("click", () => action("rotate"));
  load();
 }
 const observer = new MutationObserver(mount);
 const start = () => { const main = $("#jj-main"); if (main) { observer.observe(main, { childList: true, subtree: true }); mount(); } };
 if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true }); else start();
})();
