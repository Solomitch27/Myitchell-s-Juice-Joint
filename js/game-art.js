/* PROMPT 023 — game artwork health + graceful fallbacks.
   Keeps original asset URLs and artwork intact; never substitutes generic art. */
(() => {
  "use strict";
  const markBroken = (img) => {
    if (!(img instanceof HTMLImageElement)) return;
    if (img.closest(".jj-game-chip")) {
      img.closest(".jj-game-chip").classList.add("jj-chip-missing");
      return;
    }
    if (img.closest(".jj-game-art")) {
      img.closest(".jj-game-art").classList.add("jj-art-missing");
    }
  };
  const check = (root) => {
    (root || document).querySelectorAll(".jj-game-card img").forEach((img) => {
      if (img.complete && img.naturalWidth === 0) markBroken(img);
    });
  };
  document.addEventListener("error", (event) => {
    if (event.target instanceof HTMLImageElement && event.target.closest(".jj-game-card")) markBroken(event.target);
  }, true);
  check(document);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (node.matches?.(".jj-game-card")) check(node);
        else check(node);
      });
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.JJ_GAME_ART = { check };
  console.info("JJ GAME ART LOADER READY");
})();
