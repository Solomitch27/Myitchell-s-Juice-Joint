
window.JJ_NAVIGATION = [
  { label: "Casino", icon: "♠", target: "casino" },
  { label: "Sportsbook", icon: "◎", target: "sports" },
  { label: "The Cage", icon: "▣", target: "cage" },
  { label: "The Vault", icon: "◈", target: "vault" },
  { label: "VIP Club", icon: "★", target: "vip" },
  { label: "The Lounge", icon: "♧", target: "lounge" },
  { label: "Bonus Hunt", icon: "✦", target: "bonus-hunt" },
  { label: "Pitboss 27", icon: "⚙", target: "pitboss" }
];

window.JJ_openSection = function(target) {
  window.dispatchEvent(
    new CustomEvent("jj:navigate", {
      detail: { target }
    })
  );
};
