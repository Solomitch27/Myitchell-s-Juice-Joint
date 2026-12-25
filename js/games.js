/* MYITCHELL'S JUICE JOINT — MASTER GAME REGISTRY
   Keep every lobby title in one registry so featured and lobby cards stay in sync.
*/
window.JJ_GAMES = [
  {
    id: "juice-joint-dice",
    name: "Juice Joint Dice",
    category: "Table Games",
    type: "Two Dice · 97% Target RTP",
    status: "live",
    demo: true,
    image: "assets/games/dice/dice-cover.jpg",
    chip: "assets/games/dice/dice-chip.png",
    description: "A private gold-trimmed dice table with low, high, exact totals and doubles."
  },
  {
    id: "couch-lock",
    name: "Couch Lock",
    category: "Slots",
    type: "7×7 • CLUSTER PAYS • MAX 1000×",
    rows: 7,
    cols: 7,
    status: "live",
    demo: true,
    image: "assets/games/couch-lock.svg?v=20261222-symbol-art1",
    chip: "assets/chips/couch-lock.svg?v=dog3",
    symbols: "https://6c8f14189280f0bfb1f1328714061819.cdn.bubble.io/f1797855551862x976498462760142300/couch-lock-symbol-sheet.png?_gl=1*1w8ja8d*_gcl_au*MTE5MTA3MzAwNC4xNzk1MzYwNDk2*_ga*MTk5NzkwNDkwOS4xNzk3ODU1MTAxJGo1OSRsMCRoMA",
    description: "A high-volatility cannabis cluster adventure with expanding wins.",
    featured: true
  },
  {
    id: "solos-stash",
    name: "Solo's Stash",
    category: "Slots",
    type: "5×4 • EXPANDING WILDS • MAX 500×",
    rows: 4,
    cols: 5,
    status: "live",
    demo: true,
    image: "assets/games/solos-stash.svg?v=20261222-symbol-art1",
    chip: "assets/chips/solos-stash.svg?v=logo3",
    description: "Break into the midnight stash vault. Gold WILD symbols expand across a full reel and substitute for paying symbols.",
    featured: true
  },
  {
    id: "christmas-heist",
    name: "Christmas Heist",
    category: "Slots",
    type: "5×3 • HOLD & WIN • MAX 1000×",
    rows: 5,
    cols: 3,
    status: "live",
    demo: true,
    image: "assets/games/christmas-heist.svg?v=20261222-symbol-art1",
    chip: "assets/chips/christmas-heist.svg?v=logo3",
    description: "A cinematic North Pole vault job with loot symbols and a respin Hold & Win vault bonus.",
    featured: true
  },
  {
    id: "bio-hazard-1000",
    name: "Bio Hazard 1000",
    category: "Slots",
    type: "6×5 • SCATTER PAYS • 100× / 250× BUY",
    rows: 5,
    cols: 6,
    status: "live",
    demo: true,
    image: "assets/games/bio-hazard.svg?v=20261222-symbol-art1",
    chip: "assets/chips/bio-hazard.svg?v=logo3",
    description: "Tumbling symbols and stacked toxic multipliers.",
    featured: true
  },
  {
    id: "snowball-blitz",
    name: "Snowball Blitz",
    category: "Slots",
    type: "6×5 • SCATTER PAYS • MULTIPLIER BOMBS",
    rows: 5,
    cols: 6,
    status: "coming-soon",
    image: "assets/games/snowball-blitz.svg?v=20261221-artmatch1",
    chip: "assets/chips/snowball-blitz.svg?v=logo3",
    description: "A winter storm of expanding features and virtual-credit multipliers.",
    featured: true
  },
  {
    id: "midnight-blackjack",
    name: "Midnight Blackjack",
    category: "Table Games",
    type: "Blackjack",
    status: "live",
    demo: true,
    image: "assets/games/midnight-blackjack.svg?v=20261221-artmatch1",
    chip: "assets/chips/midnight-blackjack.svg?v=logo3",
    description: "Classic blackjack at the Midnight Lounge.",
    featured: true
  }
];

window.JJ_FEATURED_GAMES = window.JJ_GAMES.filter(game => game.featured);

window.JJ_GAME_CATEGORIES = [
  "All Games",
  "Slots",
  "Originals",
  "Table Games",
  "Live Casino",
  "Favorites",
  "Recently Played"
];

console.log("JJ GAME REGISTRY LOADED:", window.JJ_GAMES.length);
