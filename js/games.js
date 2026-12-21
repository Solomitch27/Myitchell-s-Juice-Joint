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
    image: "assets/symbols/couch-lock-real-art.webp?v=1",
    chip: "assets/symbols/couch-lock-real-art.webp?v=1",
    description: "A high-volatility cannabis cluster adventure with expanding wins.",
    featured: true
  },
  {
    id: "solos-stash",
    name: "Solo's Stash",
    category: "Slots",
    type: "Expanding Wilds",
    rows: 4,
    cols: 5,
    status: "live",
    demo: true,
    image: "assets/games/solos-stash.svg?v=art2",
    chip: "assets/chips/solos-stash.svg?v=art2",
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
    image: "assets/games/christmas-heist.svg?v=art2",
    chip: "assets/chips/christmas-heist.svg?v=art2",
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
    image: "https://6c8f14189280f0bfb1f1328714061819.cdn.bubble.io/f1796490844427x850506778159566300/Neon%20Mad%20Scientist%20in%20the%20Lab.png",
    chip: "https://6c8f14189280f0bfb1f1328714061819.cdn.bubble.io/f1796490844427x850506778159566300/Neon%20Mad%20Scientist%20in%20the%20Lab.png",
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
    image: "assets/games/snowball-blitz.svg?v=art2",
    chip: "assets/games/snowball-blitz.svg?v=art2",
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
    image: "assets/games/midnight-blackjack.svg?v=art2",
    chip: "assets/games/midnight-blackjack.svg?v=art2",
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
