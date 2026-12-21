window.JJ_NAVIGATION = [
  { label: "Home", icon: "⌂", target: "casino" },
  { label: "Casino", icon: "♠", target: "casino" },
  { label: "Sportsbook", icon: "◎", target: "sports" },
  { label: "Live Casino", icon: "♦", target: "live-casino" },
  { label: "The Cage", icon: "▣", target: "cage" },
  { label: "The Vault", icon: "◈", target: "vault" },
  { label: "Promotions", icon: "✧", target: "bonus-hunt" },
  { label: "VIP", icon: "♛", target: "vip" },
  { label: "Lounge Chat", icon: "♧", target: "lounge" },
  { label: "Recent Hits", icon: "✧", target: "recent-hits" },
  { label: "Bonuses", icon: "✦", target: "bonus-hunt" },
  { label: "PitBoss 27", icon: "◷", target: "pitboss" }
];

window.JJ_openSection = function(target) {
  window.dispatchEvent(new CustomEvent("jj:navigate", { detail: { target } }));
};
