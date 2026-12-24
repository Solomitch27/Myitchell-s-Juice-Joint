/* Shared lounge experience: first-visit acknowledgment + procedural Web Audio. */
(() => {
  "use strict";
  const ACK_KEY = "jj_21plus_ack_v1";
  const MUTE_KEY = "jj_audio_muted_v1";
  const readBool = (key, fallback) => {
    try { const value = localStorage.getItem(key); return value === null ? fallback : value === "true"; }
    catch { return fallback; }
  };
  let muted = readBool(MUTE_KEY, false);
  let audioContext = null;
  const ensureAudio = () => {
    if (muted) return null;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    if (!audioContext) audioContext = new Audio();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    return audioContext;
  };
  const tone = (frequency, duration, type = "sine", gain = .035, endFrequency = frequency) => {
    const ctx = ensureAudio(); if (!ctx) return;
    const now = ctx.currentTime, oscillator = ctx.createOscillator(), volume = ctx.createGain();
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
    volume.gain.setValueAtTime(gain, now); volume.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(volume); volume.connect(ctx.destination); oscillator.start(now); oscillator.stop(now + duration);
  };
  const syncMute = () => {
    document.querySelectorAll("[data-jj-sound-toggle]").forEach(button => {
      button.setAttribute("aria-pressed", String(!muted));
      button.textContent = muted ? "SOUND OFF" : "SOUND ON";
      button.setAttribute("aria-label", muted ? "Unmute lounge sounds" : "Mute lounge sounds");
    });
  };
  const setMuted = value => {
    muted = !!value;
    try { localStorage.setItem(MUTE_KEY, String(muted)); } catch {}
    syncMute();
    document.dispatchEvent(new CustomEvent("jj:audioMuteChanged", { detail: { muted } }));
  };
  window.JJ_AUDIO = Object.freeze({
    get muted() { return muted; }, setMuted,
    toggle() { setMuted(!muted); },
    click() { tone(520, .045, "triangle", .018, 390); },
    spinTick() { tone(760, .025, "square", .012, 620); },
    cascade() { tone(420, .16, "sine", .025, 760); },
    bigWin() { [523.25,659.25,783.99,1046.5].forEach((n,i)=>setTimeout(()=>tone(n,.28,"triangle",.035,n*1.12),i*95)); }
  });
  document.addEventListener("click", event => {
    const toggle = event.target.closest("[data-jj-sound-toggle]");
    if (toggle) { setMuted(!muted); return; }
    if (event.target.closest("button,[role=button]")) window.JJ_AUDIO.click();
  });
  const installAgeGate = () => {
    if (readBool(ACK_KEY, false)) return;
    const gate = document.createElement("section");
    gate.className = "jj-age-gate"; gate.setAttribute("role","dialog");
    gate.setAttribute("aria-modal","true"); gate.setAttribute("aria-labelledby","jj-age-title");
    gate.innerHTML = '<div class="jj-age-card"><span class="jj-age-kicker">THE MIDNIGHT LOUNGE</span><h2 id="jj-age-title">Welcome to the Joint</h2><p>This is an entertainment experience for adults 21 and older. All credits are virtual and have no cash value.</p><button type="button" data-jj-age-accept>I am 21 or older — Enter</button><small>This acknowledgment is not identity or age verification.</small></div>';
    document.body.appendChild(gate);
    const accept = gate.querySelector("[data-jj-age-accept]");
    accept.focus();
    gate.addEventListener("keydown", event => {
      if (event.key !== "Tab") return;
      event.preventDefault();
      accept.focus();
    });
    accept.addEventListener("click", () => {
      try { localStorage.setItem(ACK_KEY,"true"); } catch {}
      gate.remove(); window.JJ_AUDIO.click();
    });
  };
  document.addEventListener("DOMContentLoaded", () => {
    const header = document.querySelector(".jj-header-actions");
    if (header && !header.querySelector("[data-jj-sound-toggle]")) {
      const button = document.createElement("button");
      button.type = "button"; button.className = "jj-header-icon jj-sound-toggle";
      button.dataset.jjSoundToggle = ""; header.appendChild(button);
    }
    syncMute(); installAgeGate();
  });
})();