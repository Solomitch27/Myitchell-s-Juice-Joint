/* MYITCHELL'S JUICE JOINT — MASTER GAME REGISTRY
   Keep every lobby title in one registry so featured and lobby cards stay in sync.
*/
window.JJ_GAMES = [
  {
    id: "couch-lock",
    name: "Couch Lock",
    category: "Slots",
    type: "7×7 Cluster Pays",
    rows: 7,
    cols: 7,
    status: "live",
    demo: true,
    image: "assets/games/couch-lock.webp",
    description: "A high-volatility cannabis cluster adventure with expanding wins.",
    featured: true
  },
  {
    id: "solos-stash",
    name: "Solo's Stash",
    category: "Slots",
    type: "Expanding Wilds",
    rows: 5,
    cols: 5,
    status: "live",
    demo: true,
    image: "assets/games/solos-stash.webp",
    description: "Break into the midnight stash vault and chase the big haul.",
    featured: true
  },
  {
    id: "christmas-heist",
    name: "Santa's Vault: Christmas Heist",
    category: "Slots",
    type: "Hold & Win / Expanding Wilds",
    rows: 5,
    cols: 3,
    status: "live",
    demo: true,
    image: "assets/games/christmas-heist.webp",
    description: "A cinematic North Pole vault job packed with loot, keys and wilds.",
    featured: true
  },
  {
    id: "bio-hazard-1000",
    name: "Bio Hazard 1000",
    category: "Slots",
    type: "6×5 Scatter Pays",
    rows: 5,
    cols: 6,
    status: "live",
    demo: true,
    image: "assets/games/bio-hazard.webp",
    description: "Tumbling symbols and stacked toxic multipliers.",
    featured: true
  },
  {
    id: "snowball-blitz",
    name: "Snowball Blitz",
    category: "Slots",
    type: "Multiplier Slot",
    rows: 5,
    cols: 5,
    status: "coming-soon",
    image: "assets/games/snowball-blitz.webp",
    description: "A winter storm of expanding features and virtual-credit multipliers.",
    featured: true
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
