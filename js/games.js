/* MYITCHELL'S JUICE JOINT — MASTER GAME REGISTRY
   Keep every lobby title in one registry so featured and lobby cards stay in sync.
*/
window.JJ_GAMES = [
  {
    id: "couch-lock",
    name: "Couch Lock",
    category: "Slots",
    type: "7×7 • CLUSTER PAYS • MAX 1000×",
    rows: 7,
    cols: 7,
    status: "live",
    demo: true,
    image: "assets/optimized/neon-couch-lock-lounge.webp?v=20261223-couch-lock-hero1",
    chip: "assets/optimized/neon-couch-lock-lounge.webp?v=20261223-couch-lock-chip1",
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
    image: "assets/optimized/solo-stash-vault-hero.webp?v=20261223-art-audit2",
    chip: "assets/optimized/solo-stash-vault-hero.webp?v=20261223-raster-chip1",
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
    image: "assets/optimized/neon-christmas-heist-slot-machine-1-.webp?v=20261223-art-audit1",
    chip: "assets/optimized/neon-christmas-heist-slot-machine-1-.webp?v=20261223-raster-chip1",
    description: "A cinematic North Pole vault job with loot symbols and a respin Hold & Win vault bonus.",
    featured: true
  },
  {
    id: "bio-hazard-1000",
    name: "Bio Hazard 1000",
    category: "Slots",
    type: "6×5 • 15,625 WAYS • 100× / 250× BUY",
    rows: 5,
    cols: 6,
    status: "live",
    demo: true,
    image: "assets/optimized/neon-biohazard-slot-machine-interface-1-.webp?v=20261223-art-audit1",
    chip: "assets/optimized/neon-biohazard-slot-machine-interface-1-.webp?v=20261223-raster-chip1",
    description: "Tumbling symbols and stacked toxic multipliers.",
    featured: true
  },
  {
    id: "snowball-blitz",
    name: "Snowball Blitz",
    category: "Slots",
    type: "5×3 • FREE SPINS • MAX 500×",
    rows: 5,
    cols: 5,
    status: "coming-soon",
    image: "assets/optimized/snowball-blitz-frostbound-fortune.webp?v=20261223-art-audit1",
    chip: "assets/optimized/snowball-blitz-frostbound-fortune.webp?v=20261223-raster-chip1",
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
    image: "assets/optimized/midnight-blackjack-emerald-casino-collection.webp?v=20261223-art-audit1",
    chip: "assets/optimized/midnight-blackjack-emerald-casino-collection.webp?v=20261223-raster-chip1",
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
