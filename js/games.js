
window.JJ_GAMES = [
  {
    id: "couch-lock",
    name: "Couch Lock",
    category: "Slots",
    type: "Cluster Pays",
    rows: 7,
    cols: 7,
    status: "coming-soon",
    image: "assets/games/couch-lock.webp",
    description: "High-volatility cannabis cluster slot."
  },
  {
    id: "solos-stash",
    name: "Solo's Stash",
    category: "Slots",
    type: "Expanding Wilds",
    status: "coming-soon",
    image: "assets/games/solos-stash.webp",
    description: "A midnight vault adventure."
  },
  {
    id: "christmas-heist",
    name: "Christmas Heist",
    category: "Slots",
    type: "Hold & Win",
    status: "coming-soon",
    image: "assets/games/christmas-heist.webp",
    description: "A festive high-stakes virtual-credit heist."
  },
  {
    id: "bio-hazard-1000",
    name: "Bio Hazard 1000",
    category: "Slots",
    type: "Scatter Pays",
    rows: 5,
    cols: 6,
    status: "coming-soon",
    image: "assets/games/bio-hazard.webp",
    description: "Tumbling symbols and stacked multipliers."
  },
  {
    id: "snowball-blitz",
    name: "Snowball Blitz",
    category: "Slots",
    type: "Multiplier Slot",
    status: "coming-soon",
    image: "assets/games/snowball-blitz.webp",
    description: "A winter storm of virtual-credit multipliers."
  },
  {
    id: "midnight-blackjack",
    name: "Midnight Blackjack",
    category: "Table Games",
    type: "Blackjack",
    status: "coming-soon",
    image: "assets/games/midnight-blackjack.webp",
    description: "Classic blackjack at the Midnight Lounge."
  },
  {
    id: "midnight-keno",
    name: "Midnight Keno",
    category: "Originals",
    type: "5-Spot • 40 Number Draw",
    status: "live",
    image: "assets/games/midnight-keno.webp",
    description: "Pick five numbers. Ten are drawn. Every prize is calculated from the published paytable.",
    featured: false
  },
  { id: "midnight-crash", name: "Midnight Crash", category: "Originals", type: "Multiplier Game", status: "coming-soon", image: "assets/games/midnight-crash.webp", description: "Ride the multiplier and cash out before the crash." },
  { id: "midnight-mines", name: "Midnight Mines", category: "Originals", type: "Hazard Grid", status: "coming-soon", image: "assets/games/midnight-mines.webp", description: "Reveal safe tiles, build the multiplier, and cash out." },
  { id: "midnight-plinko", name: "Midnight Plinko", category: "Originals", type: "Risk Board", status: "coming-soon", image: "assets/games/midnight-plinko.webp", description: "Drop a chip through a custom multiplier board." },
  { id: "midnight-dice", name: "Midnight Dice", category: "Originals", type: "Over / Under", status: "coming-soon", image: "assets/games/midnight-dice.webp", description: "Set your target and test your luck." },
  { id: "midnight-roulette", name: "Midnight Roulette", category: "Table Games", type: "European Roulette", status: "coming-soon", image: "assets/games/midnight-roulette.webp", description: "A classic single-zero roulette table." }
];

window.JJ_GAME_CATEGORIES = [
  "All Games",
  "Slots",
  "Originals",
  "Table Games",
  "Live Casino",
  "Favorites",
  "Recently Played"
];
/* PROMPT 022 - GAME ARTWORK SYSTEM */

window.JJ_GAMES = [
  {
    id: "couch-lock",
    name: "Couch Lock",
    category: "Slots",
    type: "Cluster Pays",
    rows: 7,
    cols: 7,
    status: "coming-soon",
    image: "assets/games/couch-lock.webp",
    description: "A high-volatility cannabis cluster adventure.",
    featured: true
  },
  {
    id: "solos-stash",
    name: "Solo's Stash",
    category: "Slots",
    type: "Expanding Wilds",
    status: "coming-soon",
    image: "assets/games/solos-stash.webp",
    description: "Unlock the midnight stash vault.",
    featured: true
  },
  {
    id: "christmas-heist",
    name: "Christmas Heist",
    category: "Slots",
    type: "Hold & Win",
    status: "coming-soon",
    image: "assets/games/christmas-heist.webp",
    description: "A cinematic festive vault adventure.",
    featured: true
  },
  {
    id: "bio-hazard-1000",
    name: "Bio Hazard 1000",
    category: "Slots",
    type: "Scatter Pays",
    rows: 5,
    cols: 6,
    status: "coming-soon",
    image: "assets/games/bio-hazard.webp",
    description: "Tumbling symbols and stacked multipliers.",
    featured: true
  },
  {
    id: "snowball-blitz",
    name: "Snowball Blitz",
    category: "Slots",
    type: "Multiplier Slot",
    status: "coming-soon",
    image: "assets/games/snowball-blitz.webp",
    description: "A winter storm of virtual-credit multipliers.",
    featured: false
  },
  {
    id: "midnight-blackjack",
    name: "Midnight Blackjack",
    category: "Table Games",
    type: "Blackjack",
    status: "coming-soon",
    image: "assets/games/midnight-blackjack.webp",
    description: "Classic blackjack at the Midnight Lounge.",
    featured: false
  }
];

window.JJ_GAME_CATEGORIES = [
  "All Games",
  "Slots",
  "Originals",
  "Table Games",
  "Live Casino",
  "Favorites",
  "Recently Played"
];

window.JJ_FEATURED_GAMES = window.JJ_GAMES.filter(
  game => game.featured
);

console.log("JJ GAME REGISTRY LOADED:", window.JJ_GAMES.length);
