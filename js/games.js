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
    image: "https://6c8f14189280f0bfb1f1328714061819.cdn.bubble.io/f1797855568226x558647207150645000/couch-lock-cabinet.png?_gl=1*f9wdtk*_gcl_au*MTE5MTA3MzAwNC4xNzk1MzYwNDk2*_ga*MTk5NzkwNDkwOS4xNzk1MzYwMzMz*_ga_BFPVR2DEE2*czE3OTc4NTUwMTAkbzIxJGcxJHQxNzk3ODU1MzU5JGo2MCRsMCRoMA",
    chip: "https://6c8f14189280f0bfb1f1328714061819.cdn.bubble.io/f1797855589995x571020624065236900/Couch%20Lock%20Neon%20Casino%20Lounge.png?_gl=1*f9wdtk*_gcl_au*MTE5MTA3MzAwNC4xNzk1MzYwNDk2*_ga*MTk5NzkwNDkwOS4xNzk1MzYwMzMz*_ga_BFPVR2DEE2*czE3OTc4NTUwMTAkbzIxJGcxJHQxNzk3ODU1MzU5JGo2MCRsMCRoMA",
    symbols: "https://6c8f14189280f0bfb1f1328714061819.cdn.bubble.io/f1797855551862x976498462760142300/couch-lock-symbol-sheet.png?_gl=1*1w8ja8d*_gcl_au*MTE5MTA3MzAwNC4xNzk1MzYwNDk2*_ga*MTk5NzkwNDkwOS4xNzk3ODU1MTAxJGo1OSRsMCRoMA",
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
    image: "assets/games/solos-stash.svg?v=logo3",
    chip: "assets/chips/solos-stash.svg?v=logo3",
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
    image: "assets/games/christmas-heist.svg?v=logo3",
    chip: "assets/chips/christmas-heist.svg?v=logo3",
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
    chip: "assets/chips/bio-hazard.svg?v=logo3",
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
    image: "assets/games/snowball-blitz.svg?v=logo3",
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
    image: "assets/games/midnight-blackjack.svg?v=logo3",
    chip: "assets/chips/midnight-blackjack.svg?v=logo3",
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
