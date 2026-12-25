/* Juice Joint Dice table. All wallet mutations occur once, before the visual reveal. */
(() => {
  "use strict";
  const math = window.JJ_DICE_MATH;
  let ticket = [], previous = [], history = [], busy = false, timer = null, opener = null, lastWin = 0;
  const $ = id => document.getElementById(id);
  const money = cents => "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const label = id => math.markets.find(m => m.id === id).label;
  const table = () => $("jj-dice");
  const wallet = () => window.JJ_WALLET;
  const total = () => math.ticketTotal(ticket);
  function message(text) { $("jj-dice-message").textContent = text; }
  function face(a, b) {
    [$("jj-dice-one"), $("jj-dice-two")].forEach((img, i) => {
      const n = i ? b : a;
      img.src = "assets/games/dice/die-" + n + ".png";
      img.alt = "Die showing " + n;
    });
  }
  function make() {
    if (table()) return;
    const root = document.createElement("section");
    root.id = "jj-dice"; root.hidden = true;
    root.innerHTML = `<div class="jj-dice-shade" data-dice-close></div>
      <div class="jj-dice-dialog" role="dialog" aria-modal="true" aria-labelledby="jj-dice-title" tabindex="-1">
      <header class="jj-dice-header"><div><small>THE MIDNIGHT LOUNGE · TABLE GAMES</small><h2 id="jj-dice-title">Juice Joint Dice</h2></div>
      <button type="button" data-dice-close aria-label="Close Dice and return to lobby">Return to lobby</button></header>
      <div class="jj-dice-stage" aria-label="Gold-trimmed velvet dice tray">
        <img id="jj-dice-one" class="jj-dice-die one" src="assets/games/dice/die-1.png" alt="Die showing 1">
        <img id="jj-dice-two" class="jj-dice-die two" src="assets/games/dice/die-6.png" alt="Die showing 6">
      </div>
      <div class="jj-dice-stats" aria-label="Table balances">
        <div><span>BET</span><strong id="jj-dice-bet">$0.00</strong></div>
        <div><span>WIN</span><strong id="jj-dice-win">$0.00</strong></div>
        <div><span>VIP</span><strong id="jj-dice-vip">Bronze</strong></div>
        <div><span>CREDITS</span><strong id="jj-dice-credits">$0.00</strong></div>
      </div>
      <p id="jj-dice-message" class="jj-dice-message" role="status" aria-live="polite">Choose a market and add a wager.</p>
      <div class="jj-dice-work"><section aria-labelledby="jj-dice-market-title"><h3 id="jj-dice-market-title">Place a wager</h3>
        <label for="jj-dice-market">Market</label><select id="jj-dice-market"></select>
        <p id="jj-dice-odds" class="jj-dice-note"></p>
        <label for="jj-dice-stake">Stake in credits</label><input id="jj-dice-stake" type="number" inputmode="decimal" min="1" max="500" step="0.01" value="10">
        <button type="button" id="jj-dice-add">Add wager</button></section>
      <section aria-labelledby="jj-dice-ticket-title"><h3 id="jj-dice-ticket-title">Your ticket</h3>
        <ul id="jj-dice-ticket" class="jj-dice-ticket"></ul>
        <div class="jj-dice-actions"><button type="button" id="jj-dice-clear">Clear</button><button type="button" id="jj-dice-repeat">Repeat last ticket</button></div>
        <button type="button" id="jj-dice-roll" class="jj-dice-roll">Roll dice</button>
      </section></div>
      <section class="jj-dice-history"><h3>Recent rounds</h3><ol id="jj-dice-history"></ol></section>
      <p class="jj-dice-note">Virtual credits only, with zero cash value. Target RTP 97% before cent rounding. Low and high lose on 7. Gross payouts include the stake. Table limit $500 per ticket.</p>
      </div>`;
    document.body.appendChild(root);
    const select = $("jj-dice-market");
    math.markets.forEach(m => { const o = document.createElement("option"); o.value = m.id; o.textContent = m.label; select.appendChild(o); });
    root.querySelectorAll("[data-dice-close]").forEach(el => el.addEventListener("click", close));
    select.addEventListener("change", updateOdds);
    $("jj-dice-add").addEventListener("click", add);
    $("jj-dice-clear").addEventListener("click", () => { if (!busy) { ticket = []; render(); message("Ticket cleared."); } });
    $("jj-dice-repeat").addEventListener("click", () => {
      if (busy || !previous.length) return;
      if (math.ticketTotal(previous) > Math.round(wallet().getBalance() * 100)) { message("Insufficient credits for the previous ticket."); return; }
      ticket = previous.map(x => ({ ...x })); render(); message("Previous ticket restored. Roll when ready.");
    });
    $("jj-dice-roll").addEventListener("click", roll);
    document.addEventListener("keydown", e => {
      if (root.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      if (e.key === "Tab") {
        const list = [...root.querySelectorAll("button:not(:disabled), select:not(:disabled), input:not(:disabled)")];
        if (!list.length) return;
        if (e.shiftKey && (document.activeElement === list[0] || document.activeElement === root.querySelector("[role=dialog]"))) { e.preventDefault(); list.at(-1).focus(); }
        else if (!e.shiftKey && document.activeElement === list.at(-1)) { e.preventDefault(); list[0].focus(); }
      }
    });
    window.addEventListener("jj:walletUpdate", render);
  }
  function updateOdds() {
    const m = math.markets.find(x => x.id === $("jj-dice-market").value);
    $("jj-dice-odds").textContent = m.ways + " of 36 outcomes · " + (0.97 * 36 / m.ways).toFixed(3).replace(/0+$/, "").replace(/\.$/, "") + "× gross before rounding";
  }
  function render() {
    if (!table() || !wallet()) return;
    const w = wallet(), cents = total();
    $("jj-dice-bet").textContent = money(cents);
    $("jj-dice-win").textContent = money(lastWin);
    $("jj-dice-vip").textContent = w.getVipTier();
    $("jj-dice-credits").textContent = money(Math.round(w.getBalance() * 100));
    const ul = $("jj-dice-ticket"); ul.replaceChildren();
    if (!ticket.length) { const li = document.createElement("li"); li.textContent = "No wagers placed."; ul.appendChild(li); }
    ticket.forEach(item => {
      const li = document.createElement("li"), text = document.createElement("span"), remove = document.createElement("button");
      text.textContent = label(item.id) + " · " + money(item.cents);
      remove.type = "button"; remove.textContent = "Remove"; remove.disabled = busy;
      remove.setAttribute("aria-label", "Remove " + label(item.id));
      remove.onclick = () => { if (!busy) { ticket = ticket.filter(x => x.id !== item.id); render(); } };
      li.append(text, remove); ul.appendChild(li);
    });
    $("jj-dice-add").disabled = busy;
    $("jj-dice-clear").disabled = busy || !ticket.length;
    $("jj-dice-repeat").disabled = busy || !previous.length;
    $("jj-dice-roll").disabled = busy || !cents || cents > Math.round(w.getBalance() * 100);
    $("jj-dice-market").disabled = busy; $("jj-dice-stake").disabled = busy;
    updateOdds();
  }
  function add() {
    if (busy) return;
    const raw = $("jj-dice-stake").value.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) { message("Enter a stake with up to two decimal places."); return; }
    const cents = Math.round(Number(raw) * 100), id = $("jj-dice-market").value;
    if (!math.validStake(cents) || total() + cents > math.MAX_TICKET) { message("Stake must be at least $1.00 and the ticket at most $500.00."); return; }
    if (total() + cents > Math.round(wallet().getBalance() * 100)) { message("Insufficient credits."); return; }
    const existing = ticket.find(x => x.id === id);
    if (existing) existing.cents += cents; else ticket.push({ id, cents });
    render(); message("Wager added to your ticket.");
  }
  function roll() {
    const w = wallet();
    if (busy || !w || !ticket.length) return;
    const cents = total();
    if (cents > Math.round(w.getBalance() * 100)) { message("Insufficient credits."); render(); return; }
    let a, b, win;
    try { a = math.rollDie(window.crypto); b = math.rollDie(window.crypto); win = math.settle(ticket, a, b); }
    catch (error) { message(error.message); return; }
    busy = true;
    previous = ticket.map(x => ({ ...x })); ticket = []; lastWin = 0;
    w.balance = Math.round((w.getBalance() - cents / 100) * 100) / 100;
    w.record("BET", -cents / 100, "Juice Joint Dice ticket"); w.notify();
    if (win) w.creditWin(win / 100, "Juice Joint Dice payout");
    history.unshift({ a, b, cents, win }); history = history.slice(0, 10);
    const stage = table().querySelector(".jj-dice-stage");
    stage.classList.add("rolling"); message("Dice rolling…"); render();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer = window.setTimeout(() => {
      face(a, b); stage.classList.remove("rolling"); busy = false; timer = null;
      lastWin = win;
      const list = $("jj-dice-history"); list.replaceChildren();
      history.forEach(r => { const li = document.createElement("li"); li.textContent = r.a + " + " + r.b + " = " + (r.a + r.b) + " · Bet " + money(r.cents) + " · Win " + money(r.win); list.appendChild(li); });
      message("Rolled " + a + " + " + b + " = " + (a + b) + (win ? " · Gross win " + money(win) : " · No winning wagers."));
      render();
    }, reduced ? 0 : 900);
  }
  function open() {
    if (!wallet()) return;
    make(); opener = document.activeElement;
    table().hidden = false; document.body.classList.add("jj-game-open");
    render(); table().querySelector("[role=dialog]").focus();
  }
  function close() {
    if (!table()) return;
    table().hidden = true; document.body.classList.remove("jj-game-open");
    if (opener && opener.isConnected) opener.focus();
  }
  document.addEventListener("jj:launchGame", e => { if (e.detail?.gameId === "juice-joint-dice") open(); });
})();
