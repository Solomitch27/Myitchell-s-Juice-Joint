
window.JJ_JOKES = {
  welcome: [
    "Welcome to the good side of the juice.",
    "Your seat is waiting. Your luck is questionable.",
    "Fresh juice. Fresh chances.",
    "The Midnight Lounge is officially open."
  ],

  win: [
    "BAWWSS! THAT ONE HAD SOME JUICE!",
    "Somebody check the vault!",
    "Your luck just walked in wearing expensive shoes.",
    "THAT'S WHAT WE CALL A JUICY COMEBACK!"
  ],

  loss: [
    "Well... that spin had other plans.",
    "The juice wasn't worth the squeeze.",
    "Even legends have questionable spins.",
    "Your credits are taking a scenic route."
  ],

  sportsbook: [
    "The odds are in. The confidence is questionable.",
    "Don't let a good parlay go to your head.",
    "That ticket needs a little luck and a lot of patience."
  ],

  vault: [
    "Tucking away the good stuff.",
    "The vault is looking mighty comfortable.",
    "Out of sight, still in your balance."
  ],

  get(category = "welcome") {
    const lines = this[category] || this.welcome;
    return lines[Math.floor(Math.random() * lines.length)];
  }
};
